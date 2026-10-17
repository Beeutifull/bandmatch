import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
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

  // limitInputPixels: mali fajl može da deklariše ogromnu sliku (decompression
  // bomb) koja pojede gigabajte RAM-a. 40 MP pokriva svaku telefonsku kameru.
  // sharp po defaultu ne prepisuje EXIF (GPS) u izlaz.
  const processed = await sharp(sourceBuffer, { limitInputPixels: 40_000_000 })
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

const AVATAR_DIMENSION = 512;

/**
 * Avatar se uvek ponovo enkoduje u WebP: sharp ne prepisuje EXIF, pa GPS iz
 * telefonske fotografije ne završava u javno dostupnom fajlu. Bajtovi koji nisu
 * slika bacaju grešku umesto da se sačuvaju kao takvi.
 */
export async function processAvatar(sourceBuffer: Buffer): Promise<Buffer> {
  return sharp(sourceBuffer, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize(AVATAR_DIMENSION, AVATAR_DIMENSION, { fit: "cover" })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer();
}
