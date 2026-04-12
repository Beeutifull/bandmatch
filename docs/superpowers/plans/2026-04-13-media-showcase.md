# Media Showcase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dodati pravi showcase mehanizam na profile — do **3 videa (max 60s, transcoded)** i **do 4 slike (resized + WebP)** po profilu, sa drag-reorder, featured flag, auto-generisan thumbnail.

**Architecture:**
- **Upload:** multipart POST → server snima source → kreira `Media` row sa statusom `PROCESSING` (video) ili `READY` (image) → background worker transkodira
- **Video transcoding:** ffmpeg pipeline (CRF 20, H.264 1080p cap, AAC 192k, preset medium) via `fluent-ffmpeg` + `@ffmpeg-installer/ffmpeg` (self-contained binary)
- **Image processing:** `sharp` (resize max 1600x1600, WebP quality 85)
- **Background worker:** jednostavan setInterval u `custom-server.ts` — polls `PROCESSING` rowove, atomic claim, obradi, update status, emit Socket.io event
- **Limits enforcement:** server-side count check + client-side disable kad dostignuto
- **Showcase UI:** drag-reorder (via `@dnd-kit/sortable`), featured toggle, delete, auto-thumbnail za video (prvi frame na 1s)

**Tech Stack:** Postojeći (Next.js 15, Prisma, Socket.io) + nove zavisnosti: `fluent-ffmpeg`, `@ffmpeg-installer/ffmpeg`, `sharp`, `@dnd-kit/core`, `@dnd-kit/sortable`.

**Non-goals:**
- **Inline autoplay na search karticama** — V2. Za V1: thumbnail + click → profil ili modal play
- **Chunked upload za fajlove preko 200MB** — jedan POST request, 200MB cap. Ako zahteva više, V2.
- **Client-side transcoding (ffmpeg.wasm)** — V2. Server je odgovoran za sve.
- **CDN / S3 storage** — Phase 6. Za sada local disk `uploads/` folder.
- **Watermarking / copyright detection** — Phase 6 + legal.

---

## Pre-requisite: ffmpeg na sistemu

Koristimo `@ffmpeg-installer/ffmpeg` paket koji nosi statičan binary — ne traži system-level `ffmpeg` install. Radi out-of-the-box na macOS, Linux i Windows.

**Prednost:** 0 setup koraka za developer-a i deploy. **Mana:** ~30MB veći `node_modules` (paket sa binary-jem po platformi).

---

## File Structure

**Modify:**
- `apps/web/prisma/schema.prisma` — Proširiti `Media` model sa 8 novih polja + `MediaStatus` enum
- `apps/web/package.json` — dodati 5 novih zavisnosti
- `apps/web/custom-server.ts` — import i pokrenuti `startMediaWorker()`
- `apps/web/app/api/upload/route.ts` — integrisati sa novim upload flow-om (za video + image — kreiraj Media row, triggeruj transcoding)
- `apps/web/app/(app)/profil/izmeni/page.tsx` — zameniti postojeću media sekciju sa `MediaShowcaseEditor` komponentom
- `apps/web/app/(app)/profil/[id]/page.tsx` — zameniti postojeću public media display sa `MediaShowcase` komponentom
- `apps/web/lib/validators.ts` — dodati `mediaLimits` helper

**Create:**
- `apps/web/lib/media/transcode.ts` — funkcija za ffmpeg transcoding + thumbnail extraction
- `apps/web/lib/media/image.ts` — funkcija za sharp resize + WebP conversion
- `apps/web/lib/media/worker.ts` — background worker sa setInterval poll
- `apps/web/lib/media/paths.ts` — konstante za upload folder-e
- `apps/web/actions/media.ts` — server actions: `deleteMedia`, `reorderMedia`, `setFeaturedMedia`, `getMediaStatus`
- `apps/web/components/profile/media-showcase.tsx` — public read-only view
- `apps/web/components/profile/media-showcase-editor.tsx` — editor sa drag-reorder + featured + delete
- `apps/web/components/profile/media-upload-button.tsx` — upload button sa progress state
- `apps/web/hooks/use-media-realtime.ts` — Socket.io listener za media events

---

## Task 1: Schema + dependencies

**Files:**
- Modify: `apps/web/prisma/schema.prisma`
- Install: 5 npm paketa

- [ ] **Step 1: Proširiti Media model + dodati MediaStatus enum**

U `prisma/schema.prisma`, pronaći `model Media` (red ~222). Trenutni:

```prisma
model Media {
  id          String    @id @default(cuid())
  userId      String    @map("user_id")
  type        MediaType
  url         String
  title       String?
  description String?
  duration    Int?
  size        Int?
  sortOrder   Int       @default(0) @map("sort_order")
  createdAt   DateTime  @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("media")
}

enum MediaType {
  AUDIO
  VIDEO
  IMAGE
}
```

Zameniti sa:

```prisma
model Media {
  id                   String      @id @default(cuid())
  userId               String      @map("user_id")
  type                 MediaType
  status               MediaStatus @default(READY)
  url                  String
  thumbnailUrl         String?     @map("thumbnail_url")
  title                String?
  description          String?
  duration             Int?
  width                Int?
  height               Int?
  originalSize         Int?        @map("original_size")
  finalSize            Int?        @map("final_size")
  sortOrder            Int         @default(0) @map("sort_order")
  featured             Boolean     @default(false)
  errorMessage         String?     @map("error_message")
  processingStartedAt  DateTime?   @map("processing_started_at")
  createdAt            DateTime    @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, type])
  @@map("media")
}

enum MediaType {
  AUDIO
  VIDEO
  IMAGE
}

enum MediaStatus {
  UPLOADING
  PROCESSING
  READY
  FAILED
}
```

**Key changes:**
- `size` → razvojeno na `originalSize` + `finalSize` (za poredjenje komprese)
- Dodato: `status`, `thumbnailUrl`, `width`, `height`, `featured`, `errorMessage`, `processingStartedAt`
- `@@index([userId, type])` — ubrzava queri-je po user-u za prebrojavanje video/image limita

- [ ] **Step 2: Pokrenuti migraciju**

```bash
cd /Users/private/bandmatch/apps/web && pnpm prisma migrate dev --name media_showcase
```

Ako pita interactively, koristi workaround iz ranijih stage-ova: `yes | script -q /dev/null pnpm prisma migrate dev --name media_showcase`

- [ ] **Step 3: Instalirati zavisnosti**

```bash
cd /Users/private/bandmatch/apps/web && pnpm add \
  fluent-ffmpeg \
  @ffmpeg-installer/ffmpeg \
  sharp \
  @dnd-kit/core \
  @dnd-kit/sortable \
  @dnd-kit/utilities && \
pnpm add -D @types/fluent-ffmpeg
```

**Napomene:**
- `sharp` je native addon — pnpm će automatski kompajlirati za trenutnu platformu
- `@ffmpeg-installer/ffmpeg` nosi static binary po platformi (~30MB)
- `@dnd-kit/*` — 3 paketa za drag-drop (core + sortable + utilities)

- [ ] **Step 4: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS. Ako ne, proveri da li novi Prisma tipovi kompajliraju (MediaStatus enum treba da postane dostupan).

---

## Task 2: Transcoding + image processing biblioteke

**Files:**
- Create: `apps/web/lib/media/paths.ts`
- Create: `apps/web/lib/media/transcode.ts`
- Create: `apps/web/lib/media/image.ts`

- [ ] **Step 1: Napraviti `lib/media/paths.ts`**

```ts
import path from "node:path";

export const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

export const MEDIA_PATHS = {
  VIDEO_SOURCE: path.join(UPLOAD_ROOT, "video-source"),
  VIDEO_FINAL: path.join(UPLOAD_ROOT, "video"),
  VIDEO_THUMBNAILS: path.join(UPLOAD_ROOT, "thumbnails"),
  IMAGE_FINAL: path.join(UPLOAD_ROOT, "images"),
  AUDIO: path.join(UPLOAD_ROOT, "audio"),
  AVATARS: path.join(UPLOAD_ROOT, "avatars"),
} as const;

export const MEDIA_URL_PREFIX = "/api/uploads";

export function publicUrl(folder: string, fileName: string): string {
  return `${MEDIA_URL_PREFIX}/${folder}/${fileName}`;
}
```

- [ ] **Step 2: Napraviti `lib/media/transcode.ts`**

```ts
import ffmpegPath from "@ffmpeg-installer/ffmpeg";
import ffmpeg from "fluent-ffmpeg";
import { mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { MEDIA_PATHS, publicUrl } from "./paths";

ffmpeg.setFfmpegPath(ffmpegPath.path);

export interface TranscodeResult {
  finalUrl: string;
  thumbnailUrl: string;
  duration: number;
  width: number;
  height: number;
  finalSize: number;
}

export interface ProbeResult {
  duration: number;
  width: number;
  height: number;
}

// CRF 20 = near-lossless visual quality, ~40% smaller than CRF 18
const VIDEO_CRF = 20;
const VIDEO_PRESET = "medium";
const AUDIO_BITRATE = "192k";
const MAX_HEIGHT = 1080;

/**
 * Run ffprobe to get video duration + dimensions.
 * Used for validation BEFORE transcoding.
 */
export function probe(sourcePath: string): Promise<ProbeResult> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(sourcePath, (err, data) => {
      if (err) return reject(err);
      const videoStream = data.streams.find((s) => s.codec_type === "video");
      if (!videoStream) return reject(new Error("No video stream found"));
      resolve({
        duration: Math.round(data.format.duration ?? 0),
        width: videoStream.width ?? 0,
        height: videoStream.height ?? 0,
      });
    });
  });
}

/**
 * Transcode video to H.264 MP4 + extract thumbnail.
 * Deletes source on success, leaves source on failure.
 */
export async function transcodeVideo(sourcePath: string): Promise<TranscodeResult> {
  await mkdir(MEDIA_PATHS.VIDEO_FINAL, { recursive: true });
  await mkdir(MEDIA_PATHS.VIDEO_THUMBNAILS, { recursive: true });

  const baseName = randomUUID();
  const finalPath = path.join(MEDIA_PATHS.VIDEO_FINAL, `${baseName}.mp4`);
  const thumbPath = path.join(MEDIA_PATHS.VIDEO_THUMBNAILS, `${baseName}.jpg`);

  const probed = await probe(sourcePath);

  // Transcode video
  await new Promise<void>((resolve, reject) => {
    const command = ffmpeg(sourcePath)
      .videoCodec("libx264")
      .addOption("-crf", String(VIDEO_CRF))
      .addOption("-preset", VIDEO_PRESET)
      .audioCodec("aac")
      .audioBitrate(AUDIO_BITRATE)
      .format("mp4")
      .addOption("-movflags", "+faststart"); // enables streaming via progressive download

    if (probed.height > MAX_HEIGHT) {
      command.size(`?x${MAX_HEIGHT}`); // maintain aspect ratio
    }

    command
      .on("end", () => resolve())
      .on("error", (err) => reject(err))
      .save(finalPath);
  });

  // Extract thumbnail at 1s (or 0s if video is very short)
  await new Promise<void>((resolve, reject) => {
    const timestamp = probed.duration >= 2 ? "00:00:01" : "00:00:00";
    ffmpeg(sourcePath)
      .seekInput(timestamp)
      .frames(1)
      .size("?x720")
      .output(thumbPath)
      .on("end", () => resolve())
      .on("error", (err) => reject(err))
      .run();
  });

  // Get final file size
  const { stat } = await import("node:fs/promises");
  const finalStat = await stat(finalPath);

  // Probe final video for exact output dimensions (may differ after cap)
  const finalProbed = await probe(finalPath);

  // Clean up source — no longer needed
  await unlink(sourcePath).catch(() => undefined);

  return {
    finalUrl: publicUrl("video", `${baseName}.mp4`),
    thumbnailUrl: publicUrl("thumbnails", `${baseName}.jpg`),
    duration: finalProbed.duration,
    width: finalProbed.width,
    height: finalProbed.height,
    finalSize: finalStat.size,
  };
}
```

**Key details:**
- `-movflags +faststart` — moves metadata to start of file, omogućava browser streaming (progressive download)
- CRF 20 + preset medium = ~1x realtime transcoding, near-lossless
- Height cap 1080p, preserve aspect ratio via `?x1080`
- Thumbnail na 1s (ili 0s ako kraće) — izbegava black prvi frame
- Source obrisan nakon uspeha (zadržan na failure-u za debugging)

- [ ] **Step 3: Napraviti `lib/media/image.ts`**

```ts
import sharp from "sharp";
import { mkdir, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { MEDIA_PATHS, publicUrl } from "./paths";

export interface ImageProcessResult {
  finalUrl: string;
  width: number;
  height: number;
  finalSize: number;
}

const MAX_DIMENSION = 1600;
const WEBP_QUALITY = 85;

/**
 * Resize + convert to WebP. Always outputs .webp regardless of source format.
 */
export async function processImage(sourceBuffer: Buffer): Promise<ImageProcessResult> {
  await mkdir(MEDIA_PATHS.IMAGE_FINAL, { recursive: true });

  const fileName = `${randomUUID()}.webp`;
  const finalPath = path.join(MEDIA_PATHS.IMAGE_FINAL, fileName);

  const processed = await sharp(sourceBuffer)
    .rotate() // auto-rotate based on EXIF orientation
    .resize(MAX_DIMENSION, MAX_DIMENSION, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer({ resolveWithObject: true });

  await writeFile(finalPath, processed.data);

  return {
    finalUrl: publicUrl("images", fileName),
    width: processed.info.width,
    height: processed.info.height,
    finalSize: processed.info.size,
  };
}
```

**Key details:**
- `.rotate()` bez argumenata — auto-rotate na osnovu EXIF orientation (iPhone slike su često "rotated" metadata, prikazuju se pogrešno bez ovog)
- `fit: "inside"` — respektuje aspect ratio, uklapa u max dimenzije
- `withoutEnlargement: true` — ako je source manji od 1600px, ne uvećava (čuva kvalitet)
- Uvek WebP output — 30% manji od JPG pri istom kvalitetu

- [ ] **Step 4: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

---

## Task 3: Background worker

**Files:**
- Create: `apps/web/lib/media/worker.ts`
- Modify: `apps/web/custom-server.ts`

- [ ] **Step 1: Napraviti worker.ts**

```ts
import { db } from "@/lib/db";
import { transcodeVideo, probe } from "./transcode";
import path from "node:path";
import { MEDIA_PATHS } from "./paths";

const POLL_INTERVAL_MS = 5000;
const MAX_VIDEO_DURATION_SECONDS = 60;
const STALE_PROCESSING_MINUTES = 10;

let polling = false;

/**
 * Start background worker that polls DB for PROCESSING media jobs.
 * Safe to call once at app startup.
 */
export function startMediaWorker() {
  console.log("[media-worker] started");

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
    .catch((err) => console.error("[media-worker] startup cleanup failed", err));

  setInterval(processNextJob, POLL_INTERVAL_MS);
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
      console.error(`[media-worker] transcode failed for ${claimed.id}`, err);
      await db.media.update({
        where: { id: claimed.id },
        data: {
          status: "FAILED",
          errorMessage: err instanceof Error ? err.message : "Transcoding failed",
        },
      });
      emitMediaEvent(claimed.userId, "media:failed", { mediaId: claimed.id });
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
  const io = (global as { __io?: { to: (room: string) => { emit: (ev: string, data: unknown) => void } } }).__io;
  if (!io) return;
  io.to(`user:${userId}`).emit(event, payload);
}
```

**Key details:**
- Single-worker pattern: `polling` flag sprečava overlapping runs
- Stale job cleanup on startup: jobs koji su u `PROCESSING` duže od 10 min su failed
- Atomic claim: `processingStartedAt` se setuje da označi "worker je pokupio posao"
- Source URL tokom PROCESSING-a je `/api/uploads/video-source/UUID.ext`; posle transcoding-a `url` se menja na final URL
- Pre-flight duration check: odbija video duži od 60s pre nego što transkodira (ne trošimo CPU)
- Socket.io event emission kroz `global.__io` koji `custom-server.ts` već setuje

- [ ] **Step 2: Modifikovati custom-server.ts**

Na kraju `app.prepare().then(async () => { ... })` bloka, pre `httpServer.listen(...)`, dodati import i poziv:

```ts
// Na vrhu fajla:
import { startMediaWorker } from "./lib/media/worker";

// ... postojeći kod ostaje isti do kraja tijela prepare().then()

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
    startMediaWorker();
  });
});
```

- [ ] **Step 3: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

---

## Task 4: Update upload endpoint

**Files:**
- Modify: `apps/web/app/api/upload/route.ts`

Trenutni upload route čuva fajl i vraća URL — nema DB integracije, nema transcoding-a.

Zadržavamo postojeću logiku za `avatar` i `audio` (bez promene). Menjamo logiku za `video` i `image` types.

- [ ] **Step 1: Refaktor route.ts**

Zameniti ceo fajl (originalna logika za avatar + audio se ZADRŽAVA; menja se ponašanje za video + image):

```ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { rateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { processImage } from "@/lib/media/image";
import { MEDIA_PATHS, publicUrl } from "@/lib/media/paths";

const MAX_VIDEO_PER_USER = 3;
const MAX_IMAGE_PER_USER = 4;

const ALLOWED_TYPES: Record<
  string,
  { extensions: string[]; maxSize: number; folder: string }
> = {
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
    maxSize: 200 * 1024 * 1024, // 200MB raw (pre transcoding-a)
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
    return NextResponse.json(
      { error: "Previše upload-a. Sačekajte minut." },
      { status: 429 },
    );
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

  if (file.size > config.maxSize) {
    const maxMB = Math.round(config.maxSize / (1024 * 1024));
    return NextResponse.json(
      { error: `Maksimalna veličina: ${maxMB}MB` },
      { status: 400 },
    );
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
    await mkdir(folderPath, { recursive: true });
    await writeFile(path.join(folderPath, fileName), Buffer.from(bytes));

    const sourceUrl = publicUrl("video-source", fileName);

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
```

**Key changes:**
- Video: prihvata 5 formata (MP4/MOV/WebM/MKV/AVI), 200MB max, kreira DB row sa PROCESSING, worker pokupi
- Image: kroz `processImage()` → WebP, kreira DB row sa READY, vraća URL odmah
- Limit check: prebroji postojeće → odbij ako dostignuto (server-side enforcement)
- Avatar i audio ostaju netaknuti (postojeći flow, bez DB integracije)

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

---

## Task 5: Server actions (delete, reorder, featured)

**Files:**
- Create: `apps/web/actions/media.ts`

- [ ] **Step 1: Napraviti actions/media.ts**

```ts
"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { MEDIA_PATHS } from "@/lib/media/paths";

export async function deleteMedia(
  mediaId: string,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  const media = await db.media.findUnique({ where: { id: mediaId } });
  if (!media) return { error: "Medij ne postoji" };
  if (media.userId !== session.user.id) return { error: "Nemate dozvolu" };

  // Delete files from disk (best-effort, don't fail if missing)
  await deletePhysicalFiles(media.url, media.thumbnailUrl);

  await db.media.delete({ where: { id: mediaId } });

  revalidatePath("/profil/izmeni");
  revalidatePath(`/profil/${session.user.id}`);

  return { success: true };
}

export async function reorderMedia(
  mediaIds: string[],
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  // Verify all IDs belong to user
  const userMedia = await db.media.findMany({
    where: { userId: session.user.id, id: { in: mediaIds } },
    select: { id: true },
  });
  if (userMedia.length !== mediaIds.length) {
    return { error: "Nevažeća reorder lista" };
  }

  // Update sortOrder in transaction
  await db.$transaction(
    mediaIds.map((id, index) =>
      db.media.update({ where: { id }, data: { sortOrder: index } }),
    ),
  );

  revalidatePath("/profil/izmeni");
  revalidatePath(`/profil/${session.user.id}`);

  return { success: true };
}

export async function setFeaturedMedia(
  mediaId: string | null,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  // Unset previous featured
  await db.media.updateMany({
    where: { userId: session.user.id, featured: true },
    data: { featured: false },
  });

  // Set new featured (or none)
  if (mediaId) {
    const media = await db.media.findUnique({ where: { id: mediaId } });
    if (!media || media.userId !== session.user.id) {
      return { error: "Nevažeći medij" };
    }
    await db.media.update({
      where: { id: mediaId },
      data: { featured: true },
    });
  }

  revalidatePath("/profil/izmeni");
  revalidatePath(`/profil/${session.user.id}`);

  return { success: true };
}

export async function getMediaStatus(
  mediaId: string,
): Promise<{ status: string; url: string; thumbnailUrl: string | null } | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const media = await db.media.findUnique({
    where: { id: mediaId },
    select: { userId: true, status: true, url: true, thumbnailUrl: true },
  });
  if (!media || media.userId !== session.user.id) return null;

  return {
    status: media.status,
    url: media.url,
    thumbnailUrl: media.thumbnailUrl,
  };
}

async function deletePhysicalFiles(
  url: string,
  thumbnailUrl: string | null,
): Promise<void> {
  // URLs look like /api/uploads/<folder>/<filename>
  const urlToPath = (u: string): string | null => {
    const match = u.match(/^\/api\/uploads\/([^/]+)\/(.+)$/);
    if (!match) return null;
    const [, folder, fileName] = match;
    const folderMap: Record<string, string> = {
      video: MEDIA_PATHS.VIDEO_FINAL,
      "video-source": MEDIA_PATHS.VIDEO_SOURCE,
      thumbnails: MEDIA_PATHS.VIDEO_THUMBNAILS,
      images: MEDIA_PATHS.IMAGE_FINAL,
    };
    const dir = folderMap[folder];
    return dir ? path.join(dir, fileName) : null;
  };

  const main = urlToPath(url);
  if (main) await unlink(main).catch(() => undefined);

  if (thumbnailUrl) {
    const thumb = urlToPath(thumbnailUrl);
    if (thumb) await unlink(thumb).catch(() => undefined);
  }
}
```

**Key details:**
- Svi actioni zahtevaju `auth()`
- `deleteMedia` briše fizičke fajlove (main + thumbnail) pre DB delete-a
- `reorderMedia` radi u transakciji za atomičnost
- `setFeaturedMedia(null)` uklanja featured flag
- `getMediaStatus` se koristi za polling alternativu (ako Socket.io event promaši)

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

---

## Task 6: Real-time hook za media status

**Files:**
- Create: `apps/web/hooks/use-media-realtime.ts`

- [ ] **Step 1: Napraviti hook**

```tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSocket } from "@/lib/socket-client";

interface MediaReadyPayload {
  mediaId: string;
  url: string;
  thumbnailUrl: string;
}

interface MediaFailedPayload {
  mediaId: string;
}

/**
 * Listens for media processing events and triggers router.refresh()
 * so the edit page re-fetches with updated Media rows.
 */
export function useMediaRealtime(onEvent?: (mediaId: string, status: "ready" | "failed") => void) {
  const router = useRouter();

  useEffect(() => {
    const socket = getSocket();

    const handleReady = (payload: MediaReadyPayload) => {
      onEvent?.(payload.mediaId, "ready");
      router.refresh();
    };

    const handleFailed = (payload: MediaFailedPayload) => {
      onEvent?.(payload.mediaId, "failed");
      router.refresh();
    };

    socket.on("media:ready", handleReady);
    socket.on("media:failed", handleFailed);

    return () => {
      socket.off("media:ready", handleReady);
      socket.off("media:failed", handleFailed);
    };
  }, [router, onEvent]);
}
```

- [ ] **Step 2: Type-check**

---

## Task 7: MediaShowcaseEditor komponenta (drag-reorder + featured + delete + upload)

**Files:**
- Create: `apps/web/components/profile/media-showcase-editor.tsx`
- Create: `apps/web/components/profile/media-upload-button.tsx`

- [ ] **Step 1: Napraviti upload button sa progress state**

`apps/web/components/profile/media-upload-button.tsx`:

```tsx
"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Upload, Video, Image as ImageIcon } from "lucide-react";

interface Props {
  type: "video" | "image";
  disabled?: boolean;
  disabledReason?: string;
}

export function MediaUploadButton({ type, disabled, disabledReason }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error ?? "Greška pri upload-u");
        return;
      }

      if (type === "video" && data.status === "PROCESSING") {
        toast.success("Video se obrađuje. Proces traje 1-2 minuta.");
      } else {
        toast.success("Upload uspešan");
      }

      router.refresh();
    } catch (err) {
      console.error(err);
      toast.error("Greška pri upload-u");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const accept = type === "video"
    ? "video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.mkv,.avi"
    : "image/jpeg,image/png,image/webp,image/heic,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif";

  const Icon = type === "video" ? Video : ImageIcon;
  const label = type === "video" ? "Dodaj video" : "Dodaj sliku";

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
        disabled={disabled || uploading}
      />
      <Button
        type="button"
        variant="outline"
        disabled={disabled || uploading}
        onClick={() => inputRef.current?.click()}
        title={disabled ? disabledReason : undefined}
      >
        <Icon className="h-4 w-4 mr-2" />
        {uploading ? "Uploadovanje..." : label}
      </Button>
    </>
  );
}
```

- [ ] **Step 2: Napraviti editor komponentu sa drag-reorder**

`apps/web/components/profile/media-showcase-editor.tsx`:

```tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Star, Trash2, Clock, Loader2, AlertCircle, GripVertical } from "lucide-react";
import { deleteMedia, reorderMedia, setFeaturedMedia } from "@/actions/media";
import { useMediaRealtime } from "@/hooks/use-media-realtime";
import { MediaUploadButton } from "./media-upload-button";

interface MediaItem {
  id: string;
  type: "VIDEO" | "IMAGE" | "AUDIO";
  status: "UPLOADING" | "PROCESSING" | "READY" | "FAILED";
  url: string;
  thumbnailUrl: string | null;
  duration: number | null;
  featured: boolean;
  errorMessage: string | null;
}

interface Props {
  videos: MediaItem[];
  images: MediaItem[];
}

const MAX_VIDEOS = 3;
const MAX_IMAGES = 4;

export function MediaShowcaseEditor({ videos, images }: Props) {
  useMediaRealtime();

  return (
    <div className="space-y-8">
      <Section
        title="Video showcase"
        subtitle={`${videos.length} / ${MAX_VIDEOS} videa • Max 60s, prihvataju se svi formati (transkodirani automatski)`}
        items={videos}
        type="video"
        maxItems={MAX_VIDEOS}
      />
      <Section
        title="Slike"
        subtitle={`${images.length} / ${MAX_IMAGES} slika • Automatski resize + WebP kompresija`}
        items={images}
        type="image"
        maxItems={MAX_IMAGES}
      />
    </div>
  );
}

function Section({
  title,
  subtitle,
  items,
  type,
  maxItems,
}: {
  title: string;
  subtitle: string;
  items: MediaItem[];
  type: "video" | "image";
  maxItems: number;
}) {
  const [order, setOrder] = useState(items.map((i) => i.id));
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = order.indexOf(active.id as string);
    const newIndex = order.indexOf(over.id as string);
    const newOrder = arrayMove(order, oldIndex, newIndex);
    setOrder(newOrder); // optimistic

    startTransition(async () => {
      const result = await reorderMedia(newOrder);
      if ("error" in result) {
        toast.error(result.error);
        setOrder(items.map((i) => i.id)); // rollback
      }
    });
  }

  const ordered = order
    .map((id) => items.find((i) => i.id === id))
    .filter((i): i is MediaItem => !!i);

  const canUpload = items.length < maxItems;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <MediaUploadButton
          type={type}
          disabled={!canUpload}
          disabledReason={`Dosegao si limit od ${maxItems}`}
        />
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border bg-card/50 p-6 text-center text-sm text-muted-foreground">
          Nema još {type === "video" ? "videa" : "slika"}.
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={order} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {ordered.map((item) => (
                <SortableCard key={item.id} item={item} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function SortableCard({ item }: { item: MediaItem }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  function handleDelete() {
    if (!confirm("Obriši ovaj medij?")) return;
    startTransition(async () => {
      const result = await deleteMedia(item.id);
      if ("error" in result) {
        toast.error(result.error);
      } else {
        toast.success("Obrisano");
        router.refresh();
      }
    });
  }

  function handleFeature() {
    startTransition(async () => {
      const result = await setFeaturedMedia(item.featured ? null : item.id);
      if ("error" in result) {
        toast.error(result.error);
      } else {
        router.refresh();
      }
    });
  }

  const isProcessing = item.status === "PROCESSING" || item.status === "UPLOADING";
  const isFailed = item.status === "FAILED";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative rounded-xl overflow-hidden border ${
        item.featured ? "border-primary ring-2 ring-primary/30" : "border-border"
      } bg-card aspect-[4/3]`}
    >
      {/* Media preview */}
      {isProcessing ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/50">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground mt-2">Obrada u toku...</p>
        </div>
      ) : isFailed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-destructive/10 p-3">
          <AlertCircle className="h-6 w-6 text-destructive" />
          <p className="text-xs text-destructive mt-2 text-center">
            {item.errorMessage ?? "Greška"}
          </p>
        </div>
      ) : item.type === "VIDEO" ? (
        item.thumbnailUrl ? (
          <img src={item.thumbnailUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-muted" />
        )
      ) : (
        <img src={item.url} alt="" className="w-full h-full object-cover" />
      )}

      {/* Duration badge (video only) */}
      {item.type === "VIDEO" && item.duration && !isProcessing && !isFailed && (
        <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-medium px-1.5 py-0.5 rounded">
          <Clock className="inline h-2.5 w-2.5 mr-0.5" />
          {item.duration}s
        </span>
      )}

      {/* Featured badge */}
      {item.featured && (
        <span className="absolute top-2 left-2 bg-primary text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-1">
          <Star className="h-2.5 w-2.5 fill-current" />
          Featured
        </span>
      )}

      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-2 right-2 p-1 rounded bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
        aria-label="Prevlači za promenu redosleda"
      >
        <GripVertical className="h-4 w-4" />
      </div>

      {/* Action buttons */}
      <div className="absolute bottom-2 left-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {!isProcessing && !isFailed && (
          <button
            type="button"
            onClick={handleFeature}
            disabled={isPending}
            className="p-1.5 rounded bg-black/70 text-white hover:bg-black/90"
            aria-label={item.featured ? "Ukloni featured" : "Postavi kao featured"}
          >
            <Star
              className={`h-3.5 w-3.5 ${item.featured ? "fill-current text-amber-400" : ""}`}
            />
          </button>
        )}
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          className="p-1.5 rounded bg-black/70 text-white hover:bg-destructive"
          aria-label="Obriši medij"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
```

**Key details:**
- Koristi `@dnd-kit/sortable` za drag-reorder (pointer + keyboard sensors za a11y)
- Optimistic reorder state sa rollback na greški
- Progressive states: UPLOADING/PROCESSING → spinner, FAILED → error, READY → thumbnail
- Featured toggle klikom na zvezdicu
- Duration badge za video
- Responsive grid: 2 stubca mobile, 3 desktop
- Group hover za action buttons (drag handle + featured + delete vidljivi samo na hover-u)

- [ ] **Step 3: Type-check**

---

## Task 8: MediaShowcase public view komponenta

**Files:**
- Create: `apps/web/components/profile/media-showcase.tsx`

- [ ] **Step 1: Public read-only showcase**

```tsx
"use client";

import { useState } from "react";
import { Play, Star } from "lucide-react";

interface MediaItem {
  id: string;
  type: "VIDEO" | "IMAGE" | "AUDIO";
  status: string;
  url: string;
  thumbnailUrl: string | null;
  duration: number | null;
  featured: boolean;
}

interface Props {
  media: MediaItem[];
}

export function MediaShowcase({ media }: Props) {
  const [playingId, setPlayingId] = useState<string | null>(null);

  // Filter to READY only, sort featured first then by sortOrder (already sorted by DB)
  const ready = media.filter((m) => m.status === "READY");
  const videos = ready.filter((m) => m.type === "VIDEO");
  const images = ready.filter((m) => m.type === "IMAGE");

  // Featured video (if any) goes first
  const sortedVideos = [...videos].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

  if (videos.length === 0 && images.length === 0) return null;

  return (
    <div className="space-y-6">
      {/* Videos */}
      {sortedVideos.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xl font-semibold text-primary">Video showcase</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedVideos.map((item) => (
              <VideoCard
                key={item.id}
                item={item}
                playing={playingId === item.id}
                onPlay={() => setPlayingId(item.id)}
                onClose={() => setPlayingId(null)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Images */}
      {images.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xl font-semibold text-primary">Slike</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {images.map((item) => (
              <img
                key={item.id}
                src={item.url}
                alt=""
                className="w-full aspect-square object-cover rounded-xl"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function VideoCard({
  item,
  playing,
  onPlay,
  onClose,
}: {
  item: MediaItem;
  playing: boolean;
  onPlay: () => void;
  onClose: () => void;
}) {
  if (playing) {
    return (
      <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
        <video
          src={item.url}
          controls
          autoPlay
          className="w-full h-full"
          onEnded={onClose}
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onPlay}
      className="relative group rounded-xl overflow-hidden bg-card border border-border aspect-video"
      aria-label="Pusti video"
    >
      {item.thumbnailUrl ? (
        <img
          src={item.thumbnailUrl}
          alt=""
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="w-full h-full bg-muted" />
      )}
      {/* Play button overlay */}
      <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/20 transition-colors">
        <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center">
          <Play className="h-6 w-6 text-black fill-current ml-1" />
        </div>
      </div>
      {/* Duration */}
      {item.duration && (
        <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs font-medium px-2 py-0.5 rounded">
          {item.duration}s
        </span>
      )}
      {/* Featured */}
      {item.featured && (
        <span className="absolute top-2 left-2 bg-primary text-white text-xs font-semibold px-2 py-0.5 rounded flex items-center gap-1">
          <Star className="h-3 w-3 fill-current" />
          Featured
        </span>
      )}
    </button>
  );
}
```

**Key details:**
- Click thumbnail → inline video play (ne modal, jednostavnije)
- Featured video je prvi u gridu
- Samo READY stavke se prikazuju (PROCESSING/FAILED nisu javni)
- Slike u standalone gridu (4 stupca desktop, 2 mobile)

- [ ] **Step 2: Type-check**

---

## Task 9: Integracija u profile stranice

**Files:**
- Modify: `apps/web/app/(app)/profil/izmeni/page.tsx` — dodati MediaShowcaseEditor
- Modify: `apps/web/app/(app)/profil/[id]/page.tsx` — dodati MediaShowcase

- [ ] **Step 1: profil/izmeni — zameniti postojeću media sekciju**

Pronaći u `app/(app)/profil/izmeni/page.tsx` gde se trenutno prikazuje media (`existingMedia` prop se prosleđuje `MusicianForm`-u). Refaktor ove stranice tako da iznad forme dodaš `MediaShowcaseEditor` komponentu.

```tsx
// Pri vrhu dodati import
import { MediaShowcaseEditor } from "@/components/profile/media-showcase-editor";
import { db } from "@/lib/db";

// U server component:
const allMedia = await db.media.findMany({
  where: { userId: session.user.id },
  orderBy: { sortOrder: "asc" },
});

const videos = allMedia.filter((m) => m.type === "VIDEO");
const images = allMedia.filter((m) => m.type === "IMAGE");

// U JSX pre MusicianForm:
<div className="space-y-6">
  <MediaShowcaseEditor videos={videos} images={images} />
  <MusicianForm {...existingProps} />
</div>
```

**Napomena:** postojeća `existingMedia` prop na `MusicianForm`-u verovatno prikazuje media unutar forme. Tu logiku **ukloniti** iz `MusicianForm`-a (ili ostaviti samo za audio) da ne dupliramo prikaz.

- [ ] **Step 2: profil/[id] — dodati MediaShowcase**

Pronaći trenutni media display u `app/(app)/profil/[id]/page.tsx` (red ~160-180 koji iterira `user.media`). Zameniti sa pozivom `MediaShowcase` komponente.

```tsx
import { MediaShowcase } from "@/components/profile/media-showcase";

// U JSX (gde je trenutno mapping media-e):
{user.media.length > 0 && (
  <MediaShowcase media={user.media} />
)}
```

**Napomena:** `user.media` treba da bude fetchovan sa svim novim poljima (status, thumbnailUrl, duration, featured). Ako trenutni query ima `select`, dodaj potrebna polja. Ako koristi `include`, automatski je.

- [ ] **Step 3: Type-check**

---

## Task 10: Proširiti validators.ts

**Files:**
- Modify: `apps/web/lib/validators.ts`

- [ ] **Step 1: Dodati limit konstante**

Na kraju `validators.ts`:

```ts
export const MEDIA_LIMITS = {
  MAX_VIDEOS_PER_USER: 3,
  MAX_IMAGES_PER_USER: 4,
  MAX_VIDEO_DURATION_SECONDS: 60,
  MAX_VIDEO_SIZE_BYTES: 200 * 1024 * 1024,
  MAX_IMAGE_SIZE_BYTES: 10 * 1024 * 1024,
} as const;
```

**Why:** konstante centralizovane pa se mogu importovati iz upload route + komponenti + worker-a.

- [ ] **Step 2: Type-check**

---

## Task 11: Finalna verifikacija + commit + push

- [ ] **Step 1: Full type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

- [ ] **Step 2: Verifikacije**

```bash
# Migracija
ls /Users/private/bandmatch/apps/web/prisma/migrations/ | grep media_showcase

# Novi fajlovi
ls /Users/private/bandmatch/apps/web/lib/media/ \
   /Users/private/bandmatch/apps/web/actions/media.ts \
   /Users/private/bandmatch/apps/web/components/profile/media-showcase.tsx \
   /Users/private/bandmatch/apps/web/components/profile/media-showcase-editor.tsx \
   /Users/private/bandmatch/apps/web/components/profile/media-upload-button.tsx \
   /Users/private/bandmatch/apps/web/hooks/use-media-realtime.ts

# Dependencies
cd /Users/private/bandmatch/apps/web && grep -E "(fluent-ffmpeg|sharp|@dnd-kit|@ffmpeg-installer)" package.json

# Worker integration
grep "startMediaWorker" /Users/private/bandmatch/apps/web/custom-server.ts
```

- [ ] **Step 3: Funkcionalni smoke test (dev mode)**

```bash
cd /Users/private/bandmatch/apps/web && pnpm dev
```

U browser-u:
1. Login kao test user
2. Idi na `/profil/izmeni`
3. Upload jednu sliku — treba READY odmah
4. Upload jedan video (mali MP4 ≤60s) — treba PROCESSING pa READY posle ~1 min
5. Drag-reorder — proveri redosled sačuvan
6. Set featured na jedan video
7. Otvori `/profil/[sopstveni-id]` — proveri public showcase prikazuje sve ispravno
8. Obriši jednu stavku
9. Pokušaj da upload-uješ 4. video — odbiti sa "limit 3"

- [ ] **Step 4: Stage & commit**

```bash
cd /Users/private/bandmatch && git add \
  apps/web/prisma \
  apps/web/package.json \
  pnpm-lock.yaml \
  apps/web/custom-server.ts \
  apps/web/app/api/upload/route.ts \
  apps/web/lib/media \
  apps/web/lib/validators.ts \
  apps/web/actions/media.ts \
  apps/web/hooks/use-media-realtime.ts \
  apps/web/components/profile/media-showcase.tsx \
  apps/web/components/profile/media-showcase-editor.tsx \
  apps/web/components/profile/media-upload-button.tsx \
  "apps/web/app/(app)/profil/izmeni/page.tsx" \
  "apps/web/app/(app)/profil/[id]/page.tsx"
git status --short
```

- [ ] **Step 5: Feature commit**

```bash
cd /Users/private/bandmatch && git commit -m "$(cat <<'EOF'
feat(media): showcase sa transcoding-om — 3 videa + 4 slike po profilu

- schema: Media proširen (status, thumbnailUrl, width, height, featured, errorMessage, processingStartedAt, originalSize, finalSize) + MediaStatus enum + migracija
- lib/media/: transcode.ts (ffmpeg CRF 20 / cap 1080p / AAC 192k / medium preset / faststart), image.ts (sharp resize 1600px / WebP 85), worker.ts (setInterval polling), paths.ts
- dependencies: fluent-ffmpeg + @ffmpeg-installer/ffmpeg (self-contained binary), sharp, @dnd-kit/core + sortable + utilities
- custom-server: pokreće startMediaWorker() pri startup-u; stale PROCESSING cleanup
- api/upload: video prihvata MP4/MOV/WebM/MKV/AVI do 200MB → kreira Media(PROCESSING), worker transkodira; image kroz sharp → Media(READY) odmah; limiti 3 videa + 4 slike server-side
- actions/media.ts: deleteMedia, reorderMedia (atomic transaction), setFeaturedMedia, getMediaStatus
- components: MediaShowcaseEditor (drag-reorder via dnd-kit, featured toggle, delete, progress states), MediaShowcase (public view, inline video play, featured prvi), MediaUploadButton
- hooks/use-media-realtime: Socket.io listener za media:ready/media:failed → router.refresh
- integration: /profil/izmeni pokazuje editor iznad forme, /profil/[id] pokazuje showcase
EOF
)"
```

NO Co-Authored-By.

- [ ] **Step 6: Push feature + commit plan doc**

```bash
cd /Users/private/bandmatch && git push origin main
cd /Users/private/bandmatch && git add docs/superpowers/plans/2026-04-13-media-showcase.md
git commit -m "docs: add media showcase implementation plan"
git push origin main
```

---

## Self-Review Checklist

- [x] Schema: Media proširen sa 8 novih polja + MediaStatus enum + @@index([userId, type])
- [x] ffmpeg binary self-contained (`@ffmpeg-installer/ffmpeg`) — 0 system setup
- [x] Transcoding: CRF 20 / H.264 / cap 1080p / AAC 192k / preset medium / faststart
- [x] Image: sharp resize max 1600 / WebP 85 / auto-rotate EXIF
- [x] Worker: single-instance setInterval polling, stale job cleanup, atomic claim via processingStartedAt
- [x] Limits: 3 videa + 4 slike server-side enforced, client-side disable kad dostignuto
- [x] Drag-reorder: @dnd-kit/sortable, optimistic update + rollback, keyboard accessible
- [x] Featured: toggle star, centralized — max 1 featured per user
- [x] Thumbnail: auto-extract prvi frame (1s) via ffmpeg
- [x] Socket.io events: media:ready + media:failed → router.refresh()
- [x] Delete: fizički fajlovi + DB row, sa auth check
- [x] Source fajl obrisan nakon transcoding-a (ušteda storage-a)
- [x] Progress states: UPLOADING → PROCESSING → READY / FAILED sa error message
- [x] Duration check: pre-flight ffprobe odbija >60s pre transcoding-a (CPU saving)
- [x] Auto-rotate EXIF za iPhone slike
- [x] Responsive grid + a11y (keyboard drag, aria-labels)

---

## Follow-ups za kasnije

**Za Stage 4 (heavy refactor):**
- MediaShowcaseEditor može imati 2 Section-a (video + image) koji su skoro isti — extract `<MediaSection>` komponentu
- MediaUploadButton handleFile logika može se iseliti u `useUploadMedia` hook

**Za Phase 6 (launch prep):**
- **S3 + CDN** umesto local disk-a — kada scale-uje, local disk se popuni brzo
- **Chunked upload** za fajlove preko 200MB (tus protocol ili UploadThing-style)
- **BullMQ + Redis queue** umesto setInterval polling-a — bolje za multi-instance deploy
- **Copyright takedown endpoint** — legal obligacija (ZZPL)
- **Watermark / moderation queue** — user-uploaded content treba review
- **Inline autoplay na search karticama** — V2 UX, dodatno popularno za discovery
- **Video preset tuning** — opcija za user-a da bira "brzo" vs "maksimalan kvalitet"
- **Progress bar tokom upload-a** (ne samo spinner) — XMLHttpRequest sa progress event-ima

---

*Created: 2026-04-13*
*Status: Spreman za izvršavanje*
