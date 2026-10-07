import { randomUUID } from "node:crypto";
import { mkdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import ffmpegPath from "@ffmpeg-installer/ffmpeg";
import ffprobePath from "@ffprobe-installer/ffprobe";
import ffmpeg from "fluent-ffmpeg";
import { MEDIA_LIMITS } from "@/lib/validators";
import { MEDIA_PATHS, publicUrl } from "./paths";

ffmpeg.setFfmpegPath(ffmpegPath.path);
ffmpeg.setFfprobePath(ffprobePath.path);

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

// Zaštita od napravljenih fajlova: trajanje iz kontejnera kontroliše onaj ko
// šalje fajl, pa izlaz sečemo na dozvoljenu dužinu bez obzira na metapodatke.
// ffmpeg deli CPU sa web serverom, pa ga ograničavamo i ubijamo posle roka.
const MAX_OUTPUT_SECONDS = MEDIA_LIMITS.MAX_VIDEO_DURATION_SECONDS;
const FFMPEG_THREADS = "2";
const FFMPEG_TIMEOUT_SECONDS = 15 * 60;
export const MAX_SOURCE_DIMENSION = 4096;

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
    const command = ffmpeg(sourcePath, { timeout: FFMPEG_TIMEOUT_SECONDS })
      // Mapiraj samo prvi video + prvi audio (audio opcioni). Telefonski snimci
      // (npr. iPhone .mov) nose i data/metadata stream sa kodekom koji ffmpeg ne
      // ume da dekodira ("Decoder (codec none) not found for input stream #0:2")
      // — bez ovog mapiranja transcode puca. -dn izbacuje data stream-ove.
      .outputOptions(["-map", "0:v:0", "-map", "0:a:0?", "-dn"])
      // Bez metapodataka izvora: telefoni upisuju GPS lokaciju snimanja.
      .outputOptions(["-map_metadata", "-1", "-map_chapters", "-1"])
      .outputOptions(["-t", String(MAX_OUTPUT_SECONDS), "-threads", FFMPEG_THREADS])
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
      .on("error", async (err) => {
        await unlink(finalPath).catch(() => undefined);
        reject(err);
      })
      .save(finalPath);
  });

  // Extract thumbnail at 1s (or 0s if video is very short)
  await new Promise<void>((resolve, reject) => {
    const timestamp = probed.duration >= 2 ? "00:00:01" : "00:00:00";
    ffmpeg(sourcePath, { timeout: 60 })
      .seekInput(timestamp)
      .outputOptions(["-map", "0:v:0"])
      .frames(1)
      .size("?x720")
      .output(thumbPath)
      .on("end", () => resolve())
      .on("error", async (err) => {
        await unlink(thumbPath).catch(() => undefined);
        // Also delete the transcoded video since we can't ship without thumbnail
        await unlink(finalPath).catch(() => undefined);
        reject(err);
      })
      .run();
  });

  // Get final file size
  const finalStat = await stat(finalPath);

  // Probe final video for exact output dimensions (may differ after cap)
  const finalProbed = await probe(finalPath);

  // Clean up source — no longer needed
  await unlink(sourcePath).catch((_err) => {});

  return {
    finalUrl: publicUrl("video", `${baseName}.mp4`),
    thumbnailUrl: publicUrl("thumbnails", `${baseName}.jpg`),
    duration: finalProbed.duration,
    width: finalProbed.width,
    height: finalProbed.height,
    finalSize: finalStat.size,
  };
}
