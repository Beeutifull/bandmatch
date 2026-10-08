import { existsSync } from "node:fs";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

export type LandingStats = {
  musicianCount: number;
  bandCount: number;
};

/**
 * Brojevi za hero sekciju. Keširani 5 min u Next data cache-u: stranica ostaje
 * dinamička (build ne sme da zavisi od baze), ali ne ide u bazu na svaki hit.
 */
export const getLandingStats = unstable_cache(
  async (): Promise<LandingStats> => {
    const [musicianCount, bandCount] = await Promise.all([
      db.musicianProfile.count(),
      db.band.count(),
    ]);
    return { musicianCount, bandCount };
  },
  ["landing-stats"],
  { revalidate: 300 },
);

/**
 * Map of portrait IDs (1..12) to a public URL, or null if no Midjourney asset
 * has been dropped in yet. Computed once on the server and passed down to
 * client section components — these components must not touch the filesystem.
 */
export type PortraitSrcs = Record<number, string | null>;

export function getPortraitSrcs(ids: number[]): PortraitSrcs {
  const result: PortraitSrcs = {};
  for (const id of ids) {
    const idStr = String(id).padStart(2, "0");
    const base = path.join(process.cwd(), "public", "landing", "portraits", idStr);
    if (existsSync(`${base}.webp`)) {
      result[id] = `/landing/portraits/${idStr}.webp`;
    } else if (existsSync(`${base}.jpg`)) {
      result[id] = `/landing/portraits/${idStr}.jpg`;
    } else {
      result[id] = null;
    }
  }
  return result;
}

/**
 * Per-portrait media for the musicians grid: an optional looping video and an
 * optional still image. The grid renders video → image → gradient placeholder,
 * so dropping in either file type swaps the gradient automatically.
 */
export type PortraitMedia = Record<number, { image: string | null; video: string | null }>;

export function getPortraitMedia(ids: number[]): PortraitMedia {
  const result: PortraitMedia = {};
  for (const id of ids) {
    const idStr = String(id).padStart(2, "0");
    const base = path.join(process.cwd(), "public", "landing", "portraits", idStr);
    const image = existsSync(`${base}.webp`)
      ? `/landing/portraits/${idStr}.webp`
      : existsSync(`${base}.jpg`)
        ? `/landing/portraits/${idStr}.jpg`
        : null;
    const video = existsSync(`${base}.mp4`)
      ? `/landing/portraits/${idStr}.mp4`
      : existsSync(`${base}.webm`)
        ? `/landing/portraits/${idStr}.webm`
        : null;
    result[id] = { image, video };
  }
  return result;
}
