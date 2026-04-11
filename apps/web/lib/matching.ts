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
  // TODO: Will be rebuilt to use new Band model in Task 7
  return [];
}
