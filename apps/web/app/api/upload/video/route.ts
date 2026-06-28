import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { MEDIA_PATHS, publicUrl } from "@/lib/media/paths";
import { rateLimit } from "@/lib/rate-limit";
import { MEDIA_LIMITS } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_EXTENSIONS = [".mp4", ".mov", ".webm", ".mkv", ".avi"];
const MAX_SIZE = MEDIA_LIMITS.MAX_VIDEO_SIZE_BYTES;

/**
 * Streaming video upload. The raw file is the request body — we pipe it straight
 * to disk (no full-file buffering in memory), then enqueue a PROCESSING Media row
 * that the transcode worker picks up. Pairs with the client XHR uploader, which
 * sends raw bytes and reports real progress.
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const { success } = rateLimit(`upload:${userId}`, 20, 60 * 1000);
  if (!success) {
    return NextResponse.json({ error: "Previše upload-a. Sačekajte minut." }, { status: 429 });
  }

  // Extension from the original filename (query). MIME (Content-Type) is checked
  // only when present — some pickers send no type for .mkv/.mov.
  const filename = req.nextUrl.searchParams.get("filename") ?? "";
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return NextResponse.json(
      { error: `Dozvoljeni formati: ${ALLOWED_EXTENSIONS.join(", ")}` },
      { status: 400 },
    );
  }
  const contentType = req.headers.get("content-type");
  if (contentType && !contentType.startsWith("video/")) {
    return NextResponse.json({ error: "Tip fajla ne odgovara video formatu." }, { status: 400 });
  }

  // Per-user video cap.
  const videoCount = await db.media.count({ where: { userId, type: "VIDEO" } });
  if (videoCount >= MEDIA_LIMITS.MAX_VIDEOS_PER_USER) {
    return NextResponse.json(
      { error: `Dosegao si limit od ${MEDIA_LIMITS.MAX_VIDEOS_PER_USER} videa.` },
      { status: 400 },
    );
  }

  // Reject early on a declared size over the limit (cheap pre-check).
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_SIZE) {
    const maxMB = Math.round(MAX_SIZE / (1024 * 1024));
    return NextResponse.json({ error: `Maksimalna veličina: ${maxMB}MB` }, { status: 413 });
  }

  if (!req.body) {
    return NextResponse.json({ error: "Telo zahteva je prazno" }, { status: 400 });
  }

  const fileName = `${randomUUID()}${ext}`;
  await mkdir(MEDIA_PATHS.VIDEO_SOURCE, { recursive: true });
  const diskPath = path.join(MEDIA_PATHS.VIDEO_SOURCE, fileName);

  // Stream body → disk, enforcing the size cap on the fly (guards a lying
  // Content-Length). On overflow or any error, delete the partial file.
  let received = 0;
  let oversize = false;
  const writeStream = createWriteStream(diskPath);
  try {
    const nodeStream = Readable.fromWeb(req.body as import("node:stream/web").ReadableStream);
    for await (const chunk of nodeStream) {
      received += chunk.length;
      if (received > MAX_SIZE) {
        oversize = true;
        break;
      }
      if (!writeStream.write(chunk)) {
        await new Promise<void>((resolve) => writeStream.once("drain", resolve));
      }
    }
    await new Promise<void>((resolve, reject) => {
      writeStream.end((err?: Error | null) => (err ? reject(err) : resolve()));
    });
  } catch (err) {
    writeStream.destroy();
    await unlink(diskPath).catch(() => undefined);
    if (err instanceof Error && err.name === "AbortError") {
      return NextResponse.json({ error: "Upload prekinut" }, { status: 499 });
    }
    return NextResponse.json({ error: "Greška pri snimanju fajla" }, { status: 500 });
  }

  if (oversize) {
    await unlink(diskPath).catch(() => undefined);
    const maxMB = Math.round(MAX_SIZE / (1024 * 1024));
    return NextResponse.json({ error: `Maksimalna veličina: ${maxMB}MB` }, { status: 413 });
  }

  try {
    const media = await db.media.create({
      data: {
        userId,
        type: "VIDEO",
        status: "PROCESSING",
        url: publicUrl("video-source", fileName),
        originalSize: received,
        sortOrder: videoCount,
      },
    });
    return NextResponse.json({ mediaId: media.id, status: "PROCESSING" });
  } catch (err) {
    // Clean up the orphaned source file if the DB insert failed.
    await unlink(diskPath).catch(() => undefined);
    throw err;
  }
}
