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
