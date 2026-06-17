import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { processImage } from "@/lib/media/image";
import { MEDIA_PATHS, publicUrl } from "@/lib/media/paths";
import { rateLimit } from "@/lib/rate-limit";
import { MEDIA_LIMITS } from "@/lib/validators";

const MAX_VIDEO_PER_USER = 4;
const MAX_IMAGE_PER_USER = 4;

const ALLOWED_TYPES: Record<string, { extensions: string[]; maxSize: number; folder: string }> = {
  avatar: {
    extensions: [".jpg", ".jpeg", ".png", ".webp"],
    maxSize: 2 * 1024 * 1024,
    folder: "avatars",
  },
  audio: {
    extensions: [".mp3", ".wav", ".ogg", ".m4a"],
    maxSize: 20 * 1024 * 1024,
    folder: "audio",
  },
  video: {
    // Prihvata sve što ffmpeg može da transkodira.
    extensions: [".mp4", ".mov", ".webm", ".mkv", ".avi"],
    maxSize: MEDIA_LIMITS.MAX_VIDEO_SIZE_BYTES, // sirovo, pre transcoding-a
    folder: "video-source", // privremeni source lokacija
  },
  image: {
    extensions: [".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".heif"],
    maxSize: 10 * 1024 * 1024, // 10MB raw
    folder: "images",
  },
};

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { success } = rateLimit(`upload:${session.user.id}`, 20, 60 * 1000);
  if (!success) {
    return NextResponse.json({ error: "Previše upload-a. Sačekajte minut." }, { status: 429 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const type = formData.get("type") as string | null;

  if (!file) {
    return NextResponse.json({ error: "Fajl nije pronađen" }, { status: 400 });
  }

  if (!type || !ALLOWED_TYPES[type]) {
    return NextResponse.json({ error: "Nevažeći tip uploada" }, { status: 400 });
  }

  const config = ALLOWED_TYPES[type];
  const ext = path.extname(file.name).toLowerCase();

  if (!config.extensions.includes(ext)) {
    return NextResponse.json(
      { error: `Dozvoljeni formati: ${config.extensions.join(", ")}` },
      { status: 400 },
    );
  }

  // MIME provera (uz ekstenziju) — ne oslanjaj se samo na ime fajla koje klijent kontroliše.
  const MIME_PREFIX: Record<string, string> = {
    avatar: "image/",
    image: "image/",
    audio: "audio/",
    video: "video/",
  };
  const expectedPrefix = MIME_PREFIX[type];
  if (expectedPrefix && file.type && !file.type.startsWith(expectedPrefix)) {
    return NextResponse.json(
      { error: "Tip fajla ne odgovara očekivanom formatu." },
      { status: 400 },
    );
  }

  if (file.size > config.maxSize) {
    const maxMB = Math.round(config.maxSize / (1024 * 1024));
    return NextResponse.json({ error: `Maksimalna veličina: ${maxMB}MB` }, { status: 400 });
  }

  const bytes = await file.arrayBuffer();

  // === VIDEO: save source, create Media row with PROCESSING, worker picks it up ===
  if (type === "video") {
    const videoCount = await db.media.count({
      where: { userId: session.user.id, type: "VIDEO" },
    });
    if (videoCount >= MAX_VIDEO_PER_USER) {
      return NextResponse.json(
        { error: `Dosegao si limit od ${MAX_VIDEO_PER_USER} videa.` },
        { status: 400 },
      );
    }

    const fileName = `${randomUUID()}${ext}`;
    const folderPath = MEDIA_PATHS.VIDEO_SOURCE;
    const sourceDiskPath = path.join(folderPath, fileName);
    await mkdir(folderPath, { recursive: true });
    await writeFile(sourceDiskPath, Buffer.from(bytes));

    const sourceUrl = publicUrl("video-source", fileName);

    try {
      const media = await db.media.create({
        data: {
          userId: session.user.id,
          type: "VIDEO",
          status: "PROCESSING",
          url: sourceUrl,
          originalSize: file.size,
          sortOrder: videoCount, // append at end
        },
      });

      return NextResponse.json({
        mediaId: media.id,
        status: "PROCESSING",
      });
    } catch (err) {
      // Clean up orphan source file if DB insert failed
      await unlink(sourceDiskPath).catch(() => undefined);
      throw err;
    }
  }

  // === IMAGE: resize + WebP, create Media row with READY ===
  if (type === "image") {
    const imageCount = await db.media.count({
      where: { userId: session.user.id, type: "IMAGE" },
    });
    if (imageCount >= MAX_IMAGE_PER_USER) {
      return NextResponse.json(
        { error: `Dosegao si limit od ${MAX_IMAGE_PER_USER} slika.` },
        { status: 400 },
      );
    }

    const result = await processImage(Buffer.from(bytes));

    try {
      const media = await db.media.create({
        data: {
          userId: session.user.id,
          type: "IMAGE",
          status: "READY",
          url: result.finalUrl,
          originalSize: file.size,
          finalSize: result.finalSize,
          width: result.width,
          height: result.height,
          sortOrder: imageCount,
        },
      });

      return NextResponse.json({
        mediaId: media.id,
        status: "READY",
        url: result.finalUrl,
      });
    } catch (err) {
      // Clean up orphan file if DB insert failed
      const match = result.finalUrl.match(/\/([^/]+)$/);
      if (match) {
        const filePath = path.join(MEDIA_PATHS.IMAGE_FINAL, match[1]);
        await unlink(filePath).catch(() => undefined);
      }
      throw err;
    }
  }

  // === LEGACY: avatar + audio (no DB integration, just URL return as before) ===
  const fileName = `${randomUUID()}${ext}`;
  const folderPath = path.join(process.cwd(), "uploads", config.folder);
  const filePath = path.join(folderPath, fileName);
  await mkdir(folderPath, { recursive: true });
  await writeFile(filePath, Buffer.from(bytes));

  const url = `/api/uploads/${config.folder}/${fileName}`;
  return NextResponse.json({ url, fileName, size: file.size });
}
