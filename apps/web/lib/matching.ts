import type { ExpLevel, LookingFor, Prisma, TravelRadius } from "@prisma/client";
import { haversine } from "@/lib/utils/geo";
import { db } from "./db";

// Public APIs:
//   - getMatchesForMusician(musicianProfileId, limit?)   musician → band[]
//   - scoreMusicianPair(viewer, candidate)               musician ↔ musician
//   (plus types: MatchScore, MatchBreakdown, MusicianMatchScore, MusicianBreakdown, MusicianForScoring)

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

// ── Helpers ────────────────────────────────────────────────────────────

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

    // Experience — bend nema agregirani nivo iskustva u ovom upitu, pa je faktor
    // neutralan (0.5) za sve bendove. (Prethodna formula `1 - |level - 1.5|/3` je
    // unosila lažnu pristrasnost ka srednjem nivou jer band-nivo nije korišćen.)
    const experienceScore = 0.5;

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

// ── Matching for Musicians (musician ↔ musician) ───────────────────────

export interface MusicianBreakdown {
  /** 0..1 — Jaccard over genreIds */
  genre: number;
  /** 0..1 — Jaccard over lookingFor enum values */
  intent: number;
  /** 0..1 — city-match or radius-modulated haversine */
  location: number;
  /** 0..1 — intent-aware: complementary for BAND/JAM, same for TEACHING, else Jaccard */
  instrument: number;
  /** 0..1 — intent-aware: similar for BAND, different for TEACHING, else similar */
  experience: number;
  /** 0..1 — Jaccard over availableDays */
  availability: number;
}

export interface MusicianMatchScore {
  userId: string;
  /** 0..100, rounded to 1 decimal */
  score: number;
  breakdown: MusicianBreakdown;
}

const MUSICIAN_WEIGHTS = {
  genre: 25,
  intent: 20,
  location: 20,
  instrument: 15,
  experience: 12,
  availability: 8,
} as const;

/** Max allowed distance (km) implied by a user's travel radius. */
const TRAVEL_RADIUS_KM: Record<TravelRadius, number> = {
  CITY_ONLY: 25,
  REGIONAL: 100,
  COUNTRY: 500,
  INTERNATIONAL: 5000,
};

/** Shape needed to score a musician. Prisma relations must be pre-loaded. */
export interface MusicianForScoring {
  userId: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  experienceLevel: ExpLevel;
  lookingFor: LookingFor[];
  availableDays: number[];
  travelRadius: TravelRadius | null;
  instrumentIds: string[];
  genreIds: string[];
}

function scoreLocation(a: MusicianForScoring, b: MusicianForScoring): number {
  const aCity = a.city.trim().toLowerCase();
  const bCity = b.city.trim().toLowerCase();
  const citiesMatch = aCity.length > 0 && aCity === bCity;

  const aHasGeo = a.latitude != null && a.longitude != null;
  const bHasGeo = b.latitude != null && b.longitude != null;

  if (aHasGeo && bHasGeo) {
    const dist = haversine(a.latitude!, a.longitude!, b.latitude!, b.longitude!);
    const maxRadiusKm = Math.max(
      TRAVEL_RADIUS_KM[a.travelRadius ?? "REGIONAL"],
      TRAVEL_RADIUS_KM[b.travelRadius ?? "REGIONAL"],
    );
    return Math.max(0, 1 - dist / maxRadiusKm);
  }

  // Fallback to city string when one or both lack coordinates.
  if (citiesMatch) return 1;
  if (aCity.length > 0 && bCity.length > 0) return 0;
  return 0.5; // not enough info
}

function scoreInstrument(a: MusicianForScoring, b: MusicianForScoring): number {
  const aIns = new Set(a.instrumentIds);
  const bIns = new Set(b.instrumentIds);

  // Missing instrument data on either side → neutral. (Also load-bearing for
  // the `bothBandish` branch below: without this, `1 - jaccard(∅, …) = 1`
  // would score empty-vs-any as a perfect complementary match.)
  if (aIns.size === 0 || bIns.size === 0) return 0.5;

  const overlap = jaccard(aIns, bIns);
  const aLF = new Set(a.lookingFor);
  const bLF = new Set(b.lookingFor);
  const bothBandish =
    (aLF.has("BAND") || aLF.has("JAM_SESSION")) && (bLF.has("BAND") || bLF.has("JAM_SESSION"));
  const eitherTeaching = aLF.has("TEACHING") || bLF.has("TEACHING");

  if (bothBandish) {
    // Reward complementary instruments (no overlap → 1.0).
    return 1 - overlap;
  }
  if (eitherTeaching) {
    // Reward shared instrument (teacher/student want the same tool).
    return overlap;
  }
  return overlap;
}

function scoreExperience(a: MusicianForScoring, b: MusicianForScoring): number {
  // Fallback `?? 1` štiti od NaN ako experienceLevel ikad bude null/nepoznata vrednost
  // (NaN bi se propagirao kroz ceo score i pokvario rangiranje).
  const aLevel = EXP_LEVEL_MAP[a.experienceLevel] ?? 1;
  const bLevel = EXP_LEVEL_MAP[b.experienceLevel] ?? 1;
  const diff = Math.abs(aLevel - bLevel); // 0..3

  const aLF = new Set(a.lookingFor);
  const bLF = new Set(b.lookingFor);
  const eitherTeaching = aLF.has("TEACHING") || bLF.has("TEACHING");

  if (eitherTeaching) return diff / 3; // bigger gap = better match
  return 1 - diff / 3; // similar = better match
}

function scoreAvailability(a: MusicianForScoring, b: MusicianForScoring): number {
  if (a.availableDays.length === 0 || b.availableDays.length === 0) return 0.5;
  const aDays = new Set(a.availableDays.map(String));
  const bDays = new Set(b.availableDays.map(String));
  return jaccard(aDays, bDays);
}

/**
 * Pure, synchronous scoring between two musicians. Both inputs must be
 * pre-loaded (no DB calls here). Returns score on 0..100 scale and a breakdown
 * on 0..1 for each factor (ready to be surfaced in tooltips).
 */
export function scoreMusicianPair(
  viewer: MusicianForScoring,
  candidate: MusicianForScoring,
): MusicianMatchScore {
  const genre = jaccard(new Set(viewer.genreIds), new Set(candidate.genreIds));

  const intentA = new Set(viewer.lookingFor);
  const intentB = new Set(candidate.lookingFor);
  const intent = intentA.size === 0 || intentB.size === 0 ? 0.5 : jaccard(intentA, intentB);

  const location = scoreLocation(viewer, candidate);
  const instrument = scoreInstrument(viewer, candidate);
  const experience = scoreExperience(viewer, candidate);
  const availability = scoreAvailability(viewer, candidate);

  const raw =
    genre * MUSICIAN_WEIGHTS.genre +
    intent * MUSICIAN_WEIGHTS.intent +
    location * MUSICIAN_WEIGHTS.location +
    instrument * MUSICIAN_WEIGHTS.instrument +
    experience * MUSICIAN_WEIGHTS.experience +
    availability * MUSICIAN_WEIGHTS.availability;

  return {
    userId: candidate.userId,
    score: Math.round(raw * 10) / 10,
    breakdown: {
      genre: Math.round(genre * 100) / 100,
      intent: Math.round(intent * 100) / 100,
      location: Math.round(location * 100) / 100,
      instrument: Math.round(instrument * 100) / 100,
      experience: Math.round(experience * 100) / 100,
      availability: Math.round(availability * 100) / 100,
    },
  };
}

// Polja potrebna za scoring. `select` umesto `include` da se ne vuče ceo
// User/MusicianProfile red (passwordHash, bio, ...) za svakog kandidata.
const SCORING_PROFILE_SELECT = {
  city: true,
  latitude: true,
  longitude: true,
  experienceLevel: true,
  lookingFor: true,
  availableDays: true,
  travelRadius: true,
  instruments: { select: { instrumentId: true } },
  genres: { select: { genreId: true } },
} satisfies Prisma.MusicianProfileSelect;

type ScoringProfile = Prisma.MusicianProfileGetPayload<{ select: typeof SCORING_PROFILE_SELECT }>;

function toScoring(
  userId: string,
  p: Omit<ScoringProfile, "instruments" | "genres"> & {
    instruments: { instrumentId: string }[];
    genres: { genreId: string }[];
  },
): MusicianForScoring {
  return {
    userId,
    city: p.city,
    latitude: p.latitude,
    longitude: p.longitude,
    experienceLevel: p.experienceLevel,
    lookingFor: p.lookingFor,
    availableDays: p.availableDays,
    travelRadius: p.travelRadius,
    instrumentIds: p.instruments.map((i) => i.instrumentId),
    genreIds: p.genres.map((g) => g.genreId),
  };
}

async function getViewerForScoring(viewerUserId: string): Promise<MusicianForScoring | null> {
  const profile = await db.musicianProfile.findUnique({
    where: { userId: viewerUserId },
    select: SCORING_PROFILE_SELECT,
  });
  return profile ? toScoring(viewerUserId, profile) : null;
}

/**
 * Fetch the viewer's musician profile + the requested candidates' musician
 * profiles, then score each candidate against the viewer.
 *
 * Returns a Map keyed by candidate userId. Entries are omitted for candidates
 * that have no musician profile. Returns an empty Map if the viewer has no
 * musician profile (e.g., not yet onboarded). Duplicate ids in
 * `candidateUserIds` are deduplicated in the returned Map.
 */
export async function getMusicianMatchesBatch(
  viewerUserId: string,
  candidateUserIds: string[],
): Promise<Map<string, MusicianMatchScore>> {
  const uniqueIds = Array.from(new Set(candidateUserIds));
  if (uniqueIds.length === 0) return new Map();

  const [viewer, candidates] = await Promise.all([
    getViewerForScoring(viewerUserId),
    db.musicianProfile.findMany({
      where: { userId: { in: uniqueIds }, user: { bannedAt: null } },
      select: { userId: true, ...SCORING_PROFILE_SELECT },
    }),
  ]);
  if (!viewer) return new Map();

  const result = new Map<string, MusicianMatchScore>();
  for (const c of candidates) {
    result.set(c.userId, scoreMusicianPair(viewer, toScoring(c.userId, c)));
  }
  return result;
}

/**
 * Return the top N musicians that match the viewer, sorted by score desc.
 * Candidate pool: up to `candidatePoolSize` onboarded users other than the
 * viewer. Each returned entry bundles the candidate's user record + their
 * musician profile + the score breakdown.
 *
 * Kandidati se učitavaju jednom, sa poljima za prikaz i za scoring zajedno,
 * pa se ocena računa iz već učitanih podataka (ranije su se isti kandidati
 * učitavali dvaput).
 *
 * Returns an empty array if the viewer has no musician profile.
 */
export async function getRecommendedMusicians(
  viewerUserId: string,
  limit = 6,
  candidatePoolSize = 50,
): Promise<
  Array<{
    userId: string;
    name: string;
    image: string | null;
    createdAt: Date;
    city: string;
    experienceLevel: ExpLevel;
    instruments: { instrument: { name: string }; isPrimary: boolean }[];
    genres: { genre: { name: string } }[];
    school: { name: string } | null;
    score: number;
    breakdown: MusicianBreakdown;
  }>
> {
  const [viewer, candidates] = await Promise.all([
    getViewerForScoring(viewerUserId),
    db.user.findMany({
      where: {
        id: { not: viewerUserId },
        musicianProfile: { isNot: null },
        bannedAt: null,
      },
      // Deterministic pool ordering — bias toward recent users when the user
      // base exceeds `candidatePoolSize`.
      orderBy: { createdAt: "desc" },
      take: candidatePoolSize,
      select: {
        id: true,
        name: true,
        image: true,
        createdAt: true,
        schoolVerification: { select: { school: { select: { name: true } } } },
        musicianProfile: {
          select: {
            ...SCORING_PROFILE_SELECT,
            instruments: {
              select: {
                instrumentId: true,
                isPrimary: true,
                instrument: { select: { name: true } },
              },
            },
            genres: { select: { genreId: true, genre: { select: { name: true } } } },
          },
        },
      },
    }),
  ]);

  if (!viewer || candidates.length === 0) return [];

  const scored = candidates
    .map((c) => {
      const p = c.musicianProfile;
      if (!p) return null;
      const s = scoreMusicianPair(viewer, toScoring(c.id, p));
      return {
        userId: c.id,
        name: c.name,
        image: c.image,
        createdAt: c.createdAt,
        city: p.city,
        experienceLevel: p.experienceLevel,
        instruments: p.instruments.map((i) => ({
          instrument: { name: i.instrument.name },
          isPrimary: i.isPrimary,
        })),
        genres: p.genres.map((g) => ({ genre: { name: g.genre.name } })),
        school: c.schoolVerification?.school ?? null,
        score: s.score,
        breakdown: s.breakdown,
      };
    })
    .filter(<T>(x: T | null): x is T => x !== null);

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
