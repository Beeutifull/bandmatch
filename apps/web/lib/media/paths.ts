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
