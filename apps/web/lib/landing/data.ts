import { existsSync } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";

export type LandingStats = {
  musicianCount: number;
  bandCount: number;
  cityCount: number;
};

export async function getLandingStats(): Promise<LandingStats> {
  const [musicianCount, bandCount, cityRows] = await Promise.all([
    db.musicianProfile.count(),
    db.band.count(),
    db.musicianProfile.findMany({
      select: { city: true },
      distinct: ["city"],
    }),
  ]);

  return {
    musicianCount,
    bandCount,
    cityCount: cityRows.length,
  };
}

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
