import { db } from "./db";
import type { ExpLevel } from "@prisma/client";

// ── Types ──────────────────────────────────────────────────────────────

export interface MatchBreakdown {
  genre: number;
  instrument: number;
  proximity: number;
  experience: number;
  availability: number;
}

export interface MatchScore {
  userId: string;
  score: number;
  breakdown: MatchBreakdown;
}

// ── Constants ──────────────────────────────────────────────────────────

const WEIGHTS = {
  genre: 30,
  instrument: 25,
  proximity: 20,
  experience: 15,
  availability: 10,
} as const;

const EXP_LEVEL_MAP: Record<ExpLevel, number> = {
  BEGINNER: 0,
  INTERMEDIATE: 1,
  ADVANCED: 2,
  PROFESSIONAL: 3,
};

const MAX_DISTANCE_KM = 50;

// ── Helpers ────────────────────────────────────────────────────────────

/** Haversine distance in km between two lat/lng points. */
function haversine(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth radius in km
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Jaccard coefficient: |A ∩ B| / |A ∪ B|, returns 0 when both sets are empty. */
function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

// ── Matching for Musicians (find bands) ────────────────────────────────

export async function getMatchesForMusician(
  musicianProfileId: string,
  limit = 20,
): Promise<MatchScore[]> {
  // Fetch the musician with their genres and instruments
  const musician = await db.musicianProfile.findUniqueOrThrow({
    where: { id: musicianProfileId },
    include: {
      genres: { select: { genreId: true } },
      instruments: { select: { instrumentId: true, skillLevel: true } },
    },
  });

  const musicianGenres = new Set(musician.genres.map((g) => g.genreId));
  const musicianInstrumentIds = new Set(
    musician.instruments.map((i) => i.instrumentId),
  );

  // Average skill level across instruments for experience comparison
  const musicianExpLevel = EXP_LEVEL_MAP[musician.experienceLevel];

  // Fetch all bands with their genres and instrument needs
  const bands = await db.bandProfile.findMany({
    include: {
      genres: { select: { genreId: true } },
      instrumentNeeds: { select: { instrumentId: true } },
    },
  });

  const scores: MatchScore[] = [];

  for (const band of bands) {
    const bandGenres = new Set(band.genres.map((g) => g.genreId));
    const bandNeededInstruments = new Set(
      band.instrumentNeeds.map((i) => i.instrumentId),
    );

    // 1. Genre overlap (Jaccard)
    const genreScore = jaccard(musicianGenres, bandGenres);

    // 2. Instrument match (does musician play what band needs?)
    let instrumentScore = 0;
    if (bandNeededInstruments.size > 0) {
      for (const id of bandNeededInstruments) {
        if (musicianInstrumentIds.has(id)) {
          instrumentScore = 1;
          break;
        }
      }
    }

    // 3. Proximity
    let proximityScore = 0;
    if (
      musician.latitude != null &&
      musician.longitude != null &&
      band.latitude != null &&
      band.longitude != null
    ) {
      const km = haversine(
        musician.latitude,
        musician.longitude,
        band.latitude,
        band.longitude,
      );
      proximityScore = Math.max(0, 1 - km / MAX_DISTANCE_KM);
    }

    // 4. Experience fit — bands don't have an experience level, use neutral 0.5
    //    (We use a neutral value since BandProfile has no experienceLevel field)
    const experienceScore = 1 - Math.abs(musicianExpLevel - 1.5) / 3;

    // 5. Availability (neutral 0.5 — bands don't have availableDays yet)
    const availabilityScore = 0.5;

    const breakdown: MatchBreakdown = {
      genre: genreScore,
      instrument: instrumentScore,
      proximity: proximityScore,
      experience: experienceScore,
      availability: availabilityScore,
    };

    const score =
      breakdown.genre * WEIGHTS.genre +
      breakdown.instrument * WEIGHTS.instrument +
      breakdown.proximity * WEIGHTS.proximity +
      breakdown.experience * WEIGHTS.experience +
      breakdown.availability * WEIGHTS.availability;

    scores.push({ userId: band.userId, score, breakdown });
  }

  // Sort descending by score and return top N
  scores.sort((a, b) => b.score - a.score);
  return scores.slice(0, limit);
}

// ── Matching for Bands (find musicians) ────────────────────────────────

export async function getMatchesForBand(
  bandProfileId: string,
  limit = 20,
): Promise<MatchScore[]> {
  // Fetch the band with genres and instrument needs
  const band = await db.bandProfile.findUniqueOrThrow({
    where: { id: bandProfileId },
    include: {
      genres: { select: { genreId: true } },
      instrumentNeeds: { select: { instrumentId: true } },
    },
  });

  const bandGenres = new Set(band.genres.map((g) => g.genreId));
  const bandNeededInstruments = new Set(
    band.instrumentNeeds.map((i) => i.instrumentId),
  );

  // Fetch all musicians with their genres and instruments
  const musicians = await db.musicianProfile.findMany({
    include: {
      genres: { select: { genreId: true } },
      instruments: { select: { instrumentId: true, skillLevel: true } },
    },
  });

  const scores: MatchScore[] = [];

  for (const musician of musicians) {
    const musicianGenres = new Set(musician.genres.map((g) => g.genreId));
    const musicianInstrumentIds = new Set(
      musician.instruments.map((i) => i.instrumentId),
    );

    // 1. Genre overlap (Jaccard)
    const genreScore = jaccard(bandGenres, musicianGenres);

    // 2. Instrument match (does musician play what band needs?)
    let instrumentScore = 0;
    if (bandNeededInstruments.size > 0) {
      for (const id of bandNeededInstruments) {
        if (musicianInstrumentIds.has(id)) {
          instrumentScore = 1;
          break;
        }
      }
    }

    // 3. Proximity
    let proximityScore = 0;
    if (
      band.latitude != null &&
      band.longitude != null &&
      musician.latitude != null &&
      musician.longitude != null
    ) {
      const km = haversine(
        band.latitude,
        band.longitude,
        musician.latitude,
        musician.longitude,
      );
      proximityScore = Math.max(0, 1 - km / MAX_DISTANCE_KM);
    }

    // 4. Experience fit (1 - |level_diff| / 3)
    //    Compare musician level against a mid-level baseline (INTERMEDIATE = 1)
    const musicianExpLevel = EXP_LEVEL_MAP[musician.experienceLevel];
    const experienceScore = 1 - Math.abs(musicianExpLevel - 1.5) / 3;

    // 5. Availability (neutral 0.5 — bands don't have availableDays yet)
    const availabilityScore = 0.5;

    const breakdown: MatchBreakdown = {
      genre: genreScore,
      instrument: instrumentScore,
      proximity: proximityScore,
      experience: experienceScore,
      availability: availabilityScore,
    };

    const score =
      breakdown.genre * WEIGHTS.genre +
      breakdown.instrument * WEIGHTS.instrument +
      breakdown.proximity * WEIGHTS.proximity +
      breakdown.experience * WEIGHTS.experience +
      breakdown.availability * WEIGHTS.availability;

    scores.push({ userId: musician.userId, score, breakdown });
  }

  // Sort descending by score and return top N
  scores.sort((a, b) => b.score - a.score);
  return scores.slice(0, limit);
}
