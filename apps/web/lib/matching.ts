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
  bandId?: string;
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
  const [musician, bands] = await Promise.all([
    db.musicianProfile.findUnique({
      where: { id: musicianProfileId },
      include: { instruments: true, genres: true },
    }),
    db.band.findMany({
      include: {
        genres: true,
        instrumentNeeds: true,
        members: true,
      },
      take: 200,
    }),
  ]);

  if (!musician) return [];

  const scores: MatchScore[] = bands.map((band) => {
    // Genre overlap (Jaccard)
    const musicianGenres = new Set(musician.genres.map((g) => g.genreId));
    const bandGenres = new Set(band.genres.map((g) => g.genreId));
    const genreScore = jaccard(musicianGenres, bandGenres);

    // Instrument match — does musician play something the band needs?
    const musicianInstrumentIds = new Set(musician.instruments.map((i) => i.instrumentId));
    const bandNeedIds = new Set(band.instrumentNeeds.map((n) => n.instrumentId));
    const instrumentMatch = [...musicianInstrumentIds].some((id) => bandNeedIds.has(id)) ? 1 : 0;

    // Proximity
    let proximityScore = 0;
    if (musician.latitude && musician.longitude && band.latitude && band.longitude) {
      const dist = haversine(musician.latitude, musician.longitude, band.latitude, band.longitude);
      proximityScore = Math.max(0, 1 - dist / 50);
    }

    // Experience
    const musicianLevel = EXP_LEVEL_MAP[musician.experienceLevel] ?? 1;
    const experienceScore = 1 - Math.abs(musicianLevel - 1.5) / 3;

    // Availability (neutral)
    const availabilityScore = 0.5;

    const score =
      genreScore * WEIGHTS.genre +
      instrumentMatch * WEIGHTS.instrument +
      proximityScore * WEIGHTS.proximity +
      experienceScore * WEIGHTS.experience +
      availabilityScore * WEIGHTS.availability;

    // Find admin userId for messaging
    const admin = band.members.find((m) => m.role === "ADMIN");

    return {
      userId: admin?.userId ?? band.createdById,
      bandId: band.id,
      score: Math.round(score * 10) / 10,
      breakdown: {
        genre: Math.round(genreScore * 100) / 100,
        instrument: instrumentMatch,
        proximity: Math.round(proximityScore * 100) / 100,
        experience: Math.round(experienceScore * 100) / 100,
        availability: availabilityScore,
      },
    };
  });

  return scores.sort((a, b) => b.score - a.score).slice(0, limit);
}

// ── Matching for Bands (find musicians) ───────────────────────────────

export async function getMatchesForBand(
  bandId: string,
  limit = 20,
): Promise<MatchScore[]> {
  const band = await db.band.findUnique({
    where: { id: bandId },
    include: { genres: true, instrumentNeeds: true },
  });

  if (!band) return [];

  const musicians = await db.musicianProfile.findMany({
    include: {
      user: { select: { id: true } },
      instruments: true,
      genres: true,
    },
    take: 200,
  });

  const scores: MatchScore[] = musicians.map((musician) => {
    const bandGenres = new Set(band.genres.map((g) => g.genreId));
    const musicianGenres = new Set(musician.genres.map((g) => g.genreId));
    const genreScore = jaccard(bandGenres, musicianGenres);

    const bandNeedIds = new Set(band.instrumentNeeds.map((n) => n.instrumentId));
    const musicianInstrumentIds = new Set(musician.instruments.map((i) => i.instrumentId));
    const instrumentMatch = [...bandNeedIds].some((id) => musicianInstrumentIds.has(id)) ? 1 : 0;

    let proximityScore = 0;
    if (band.latitude && band.longitude && musician.latitude && musician.longitude) {
      const dist = haversine(band.latitude, band.longitude, musician.latitude, musician.longitude);
      proximityScore = Math.max(0, 1 - dist / 50);
    }

    const musicianLevel = EXP_LEVEL_MAP[musician.experienceLevel] ?? 1;
    const experienceScore = 1 - Math.abs(musicianLevel - 1.5) / 3;
    const availabilityScore = 0.5;

    const score =
      genreScore * WEIGHTS.genre +
      instrumentMatch * WEIGHTS.instrument +
      proximityScore * WEIGHTS.proximity +
      experienceScore * WEIGHTS.experience +
      availabilityScore * WEIGHTS.availability;

    return {
      userId: musician.user.id,
      score: Math.round(score * 10) / 10,
      breakdown: {
        genre: Math.round(genreScore * 100) / 100,
        instrument: instrumentMatch,
        proximity: Math.round(proximityScore * 100) / 100,
        experience: Math.round(experienceScore * 100) / 100,
        availability: availabilityScore,
      },
    };
  });

  return scores.sort((a, b) => b.score - a.score).slice(0, limit);
}
