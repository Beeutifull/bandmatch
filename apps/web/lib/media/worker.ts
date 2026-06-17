import path from "node:path";
import { db } from "@/lib/db";
import { MEDIA_LIMITS } from "@/lib/validators";
import { MEDIA_PATHS } from "./paths";
import { probe, transcodeVideo } from "./transcode";

const POLL_INTERVAL_MS = 5000;
const MAX_VIDEO_DURATION_SECONDS = MEDIA_LIMITS.MAX_VIDEO_DURATION_SECONDS;
const STALE_PROCESSING_MINUTES = 20; // duži snimci (do 3 min) mogu duže da se transkodiraju
const FAILED_CLEANUP_DELAY_MS = 5000; // koliko dugo user vidi FAILED karticu pre auto-brisanja
const STALE_FAILED_MINUTES = 1; // na startup obriši sve FAILED starije od ovoga

let polling = false;

/**
 * Start background worker that polls DB for PROCESSING media jobs.
 * Safe to call once at app startup.
 */
export function startMediaWorker() {
  // On startup: reset any "stuck" PROCESSING jobs (server crashed mid-transcode)
  db.media
    .updateMany({
      where: {
        status: "PROCESSING",
        processingStartedAt: {
          lt: new Date(Date.now() - STALE_PROCESSING_MINUTES * 60 * 1000),
        },
      },
      data: {
        status: "FAILED",
        errorMessage: "Processing timed out",
      },
    })
    .catch((_err) => {});

  // Takođe obriši "stare" FAILED redove koji su ostali iz prethodnog runa
  // (setTimeout za auto-cleanup ne preživi restart servera).
  db.media
    .deleteMany({
      where: {
        status: "FAILED",
        createdAt: { lt: new Date(Date.now() - STALE_FAILED_MINUTES * 60 * 1000) },
      },
    })
    .catch((_err) => {});

  setInterval(processNextJob, POLL_INTERVAL_MS);
}

/**
 * Nakon N sekundi, obriše FAILED Media red i obavesti klijenta
 * (emit re-trigger-uje router.refresh() pa kartica nestane iz UI).
 */
function scheduleFailedCleanup(mediaId: string, userId: string) {
  setTimeout(async () => {
    try {
      await db.media.delete({ where: { id: mediaId } });
      emitMediaEvent(userId, "media:failed", { mediaId });
    } catch (_err) {
      // Ako je već obrisan (npr. user kliknuo Trash), ignoriši.
    }
  }, FAILED_CLEANUP_DELAY_MS);
}

async function processNextJob() {
  if (polling) return; // prevent overlap
  polling = true;

  try {
    // Atomic claim: find and mark one PROCESSING row as "claimed" via processingStartedAt
    const pending = await db.media.findFirst({
      where: {
        status: "PROCESSING",
        processingStartedAt: null,
      },
      orderBy: { createdAt: "asc" },
    });

    if (!pending) return;

    // Claim by setting processingStartedAt (optimistic — single-worker assumption)
    const claimed = await db.media.update({
      where: { id: pending.id },
      data: { processingStartedAt: new Date() },
    });

    try {
      const sourcePath = decodeSourcePath(claimed.url);
      // Pre-flight: check duration
      const probed = await probe(sourcePath);
      if (probed.duration > MAX_VIDEO_DURATION_SECONDS) {
        await db.media.update({
          where: { id: claimed.id },
          data: {
            status: "FAILED",
            errorMessage: `Video je duži od ${MAX_VIDEO_DURATION_SECONDS}s (${probed.duration}s)`,
          },
        });
        // Delete source
        const { unlink } = await import("node:fs/promises");
        await unlink(sourcePath).catch(() => undefined);
        emitMediaEvent(claimed.userId, "media:failed", { mediaId: claimed.id });
        scheduleFailedCleanup(claimed.id, claimed.userId);
        return;
      }

      const result = await transcodeVideo(sourcePath);

      await db.media.update({
        where: { id: claimed.id },
        data: {
          status: "READY",
          url: result.finalUrl,
          thumbnailUrl: result.thumbnailUrl,
          duration: result.duration,
          width: result.width,
          height: result.height,
          finalSize: result.finalSize,
        },
      });

      emitMediaEvent(claimed.userId, "media:ready", {
        mediaId: claimed.id,
        url: result.finalUrl,
        thumbnailUrl: result.thumbnailUrl,
      });
    } catch (err) {
      // Clean up orphan source file to prevent storage leak
      try {
        const sourcePath = decodeSourcePath(claimed.url);
        const { unlink } = await import("node:fs/promises");
        await unlink(sourcePath).catch(() => undefined);
      } catch {
        // decodeSourcePath may throw if URL format is unexpected — swallow
      }
      await db.media.update({
        where: { id: claimed.id },
        data: {
          status: "FAILED",
          errorMessage: err instanceof Error ? err.message : "Transcoding failed",
        },
      });
      emitMediaEvent(claimed.userId, "media:failed", { mediaId: claimed.id });
      scheduleFailedCleanup(claimed.id, claimed.userId);
    }
  } finally {
    polling = false;
  }
}

/**
 * Media row stores URL that points at final file. During PROCESSING,
 * we temporarily store the source file path (url field) until transcoding completes.
 * Source URL format: "/api/uploads/video-source/UUID.ext"
 * We decode it back to absolute disk path.
 */
function decodeSourcePath(url: string): string {
  // Expects /api/uploads/video-source/UUID.ext
  const match = url.match(/\/api\/uploads\/video-source\/(.+)$/);
  if (!match) throw new Error(`Invalid source URL: ${url}`);
  return path.join(MEDIA_PATHS.VIDEO_SOURCE, match[1]);
}

function emitMediaEvent(userId: string, event: string, payload: unknown) {
  // Global io is set by custom-server.ts startup
  const io = (
    global as { __io?: { to: (room: string) => { emit: (ev: string, data: unknown) => void } } }
  ).__io;
  if (!io) return;
  io.to(`user:${userId}`).emit(event, payload);
}
