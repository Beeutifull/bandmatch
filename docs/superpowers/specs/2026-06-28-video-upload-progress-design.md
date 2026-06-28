# Video upload: real progress + streaming to disk

**Date:** 2026-06-28
**Status:** Approved (design)

## Problem

Video upload uses `fetch("/api/upload", { body: formData })`. Two issues:

1. **No upload feedback.** Browser `fetch` exposes no upload-progress events, so the
   UI shows only a bare spinner. For a large video over a slow uplink that means
   minutes of no feedback — the user thinks it failed. (This is the root of the
   reported "450MB upload didn't go through, don't know why".)
2. **RAM spike.** The route reads the whole file into memory
   (`await file.arrayBuffer()` + `Buffer.from(bytes)` ≈ two copies). A 450 MB upload
   pushes the container to ~1.66 GB / 2 GB (83 %) — fine for one upload, unsafe under
   concurrency.

The 450 MB upload itself now succeeds (after the persistent-volume + memory-limit
infra fixes), but both UX and memory must be fixed properly.

## Goal

Real (non-fake) upload progress and constant, file-size-independent server memory.
Smooth, polished UX. Scope is **video only** — images/avatar/audio are unchanged.

## Approach (chosen)

Client sends the **raw file** via `XMLHttpRequest` (real `upload.onprogress`); a **new
isolated route** streams the request body straight to disk. Rejected alternatives:
client-only XHR (leaves the RAM spike), and chunked/resumable tus (overkill, YAGNI).

## Components

### 1. Server — `app/api/upload/video/route.ts` (new)

- `export const runtime = "nodejs"`, `export const dynamic = "force-dynamic"`.
- Already outside auth middleware: the matcher negative-lookahead `api/upload` also
  excludes `api/upload/video`.
- Request: raw file as body. Metadata via query: `?filename=<original>` (for the
  extension). MIME from the `Content-Type` request header.
- Flow:
  1. `auth()` → 401 if no session.
  2. `rateLimit(\`upload:${userId}\`, 20, 60_000)` → 429.
  3. Video count for user ≥ `MAX_VIDEOS_PER_USER` (4) → 400.
  4. Validate extension ∈ `.mp4 .mov .webm .mkv .avi`. If the `Content-Type` header is
     present, require it to start with `video/`; if absent/empty (some `.mkv`/`.mov`
     pickers send no type), fall back to extension only — mirrors the current
     `/api/upload` behavior (`file.type && !startsWith(...)`). → 400 on mismatch.
  5. `Content-Length` > `MAX_VIDEO_SIZE_BYTES` (500 MB) → 413.
  6. Stream `Readable.fromWeb(req.body)` → `createWriteStream(sourceDiskPath)`,
     counting bytes; if the running total exceeds the max, destroy the stream,
     unlink the partial file, return 413 (guards against a lying Content-Length).
  7. Create `Media` row (`status: PROCESSING`, `url: /api/uploads/video-source/UUID.ext`,
     `originalSize`, `sortOrder`), return `{ mediaId, status: "PROCESSING" }`.
  8. On any stream error: unlink partial, return 500.
- The existing media worker is unchanged — it already polls for PROCESSING rows.
- Remove the `type === "video"` branch from `app/api/upload/route.ts` (video now has its
  own route). Verify by grep that only `media-showcase-editor.tsx` uploads video before
  removing; if any other caller exists, point it at the new route too.

### 2. Client helper — `lib/upload/video-upload.ts` (new)

`uploadVideoWithProgress(file, { onProgress, signal }): Promise<{ mediaId: string }>`

- Wraps `XMLHttpRequest`. `xhr.upload.onprogress` → `onProgress(loaded/total)`.
- `xhr.open("POST", \`/api/upload/video?filename=${encodeURIComponent(file.name)}\`)`,
  `xhr.setRequestHeader("Content-Type", file.type)`, `xhr.send(file)`.
- `signal` (AbortSignal) → `xhr.abort()`; rejects with an `AbortError`.
- Resolves with the parsed JSON on 2xx; rejects with the server error message otherwise.

### 3. UI — `components/ui/circular-progress.tsx` (new)

SVG ring, prop `value` (0–100), smooth via CSS transition on `stroke-dashoffset`.
Reusable, presentational only.

### 4. `components/profile/media-showcase-editor.tsx` (changed)

Local state for the in-flight video job (one at a time per section, matching current
behavior):

```ts
type UploadJob = { tempId: string; file: File; progress: number; phase: "uploading" | "error"; error?: string };
```

- On file select (video): create job `{ phase: "uploading", progress: 0 }`, start
  `uploadVideoWithProgress` with an `AbortController`.
- Render in the first empty slot:
  - `uploading` → `CircularProgress` + `%` + "Slanje..." + cancel `✕`.
  - `error` → message + "Pokušaj ponovo" (re-run with same `file`) + "Odbaci" (clear job).
- On success → clear job → `router.refresh()`. The server PROCESSING row then renders the
  existing "Obrada u toku" card; realtime `media:ready` swaps in the thumbnail.
- Cancel → `controller.abort()` → clear job.

### 5. Worker — `lib/media/worker.ts` (changed)

Stop auto-deleting FAILED rows so the user can read the failure reason and dismiss it
manually (the existing FAILED card already shows `errorMessage` + a delete button):

- Remove the `scheduleFailedCleanup(...)` calls (and the helper if unused).
- Keep the startup stale-FAILED cleanup as-is (prevents indefinite accumulation).

## Data flow

```
select file → job(uploading, 0%) → XHR (onprogress 0→100)
  → server streams to disk → Media(PROCESSING) → { mediaId }
  → clear job → router.refresh() → "Obrada..." (existing)
  → worker transcode → socket media:ready → router.refresh() → thumbnail
```

## Error handling

| Failure | Server row? | UX |
|---|---|---|
| Upload network error / cancel | No (row created only after upload completes) | Client job → `error` (or cleared on cancel); "Pokušaj ponovo" re-uploads the same `File` |
| Oversize / bad type | No | 4xx from server → job `error` with message |
| Transcode failure (too long / bad codec) | Yes, `FAILED` (no longer auto-deleted) | Card shows `errorMessage` + "Odbaci" (manual). No retry — same file would fail again |

## Testing

- `pnpm --filter web exec tsc -b` and `biome check` clean.
- Live browser verification (Chrome DevTools): small video → ring 0–100 % → "Obrada" →
  thumbnail; ~450 MB → server RAM stays low (no spike to 83 %); cancel mid-upload;
  retry after a forced network error; invalid file → error + dismiss.
- Add a Playwright e2e spec under `e2e/` for the happy path if the auth setup allows it
  easily; otherwise rely on the live verification above.

## Out of scope

- Progress for images/avatar/audio (unchanged).
- Resumable/chunked uploads.
- Changing `MAX_VIDEO_SIZE_BYTES` (stays 500 MB; streaming makes it memory-safe).
