# Musician-to-Musician Matching Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Compute an intent-aware match score (0–100) between two musicians and surface it on search results and on other users' profile pages.

**Architecture:** Pure scoring function in `lib/matching.ts` that operates on already-fetched profile shapes, a batch helper that fetches one viewer + many candidates in minimal queries, then plug the resulting `Map<userId, MusicianMatchScore>` into the existing `matchScores` prop already supported by `MusicianCard` / `ResultsGrid` / `SearchTabs`. On the profile detail page, render a new `MatchCard` component above the tabs. Dashboard's existing musician→band matching (`getMatchesForMusician`) is left untouched.

**Tech Stack:** Next.js 15 App Router, Prisma + Neon, TypeScript, Tailwind, lucide-react. No test framework in the project — sanity checks run via a throwaway tsx script, then deleted.

**Weights (sum 100):**
- Žanrovi (Jaccard) — 25
- Intent poklapanje (lookingFor Jaccard) — 20
- Lokacija (city match + haversine modulated by travelRadius) — 20
- Instrumenti (intent-aware: complementary for BAND/JAM, same for TEACHING) — 15
- Iskustvo (intent-aware: similar for BAND, different for TEACHING) — 12
- Dostupni dani (day overlap) — 8

---

## File Structure

**Create:**
- `components/profile/match-card.tsx` — presentational card for profile detail page, shows total % + breakdown chips

**Modify:**
- `lib/matching.ts` — add `scoreMusicianPair`, `getMusicianMatchesBatch`, and the `MusicianMatchScore` / `MusicianBreakdown` types below the existing band-matching section
- `app/(app)/pretraga/page.tsx` — compute batch scores for signed-in viewer and pass as `matchScores` prop
- `app/(app)/profil/[id]/page.tsx` — fetch score for viewer↔profile and render `<MatchCard>`

---

## Task 1: Pure `scoreMusicianPair` + types

**Files:**
- Modify: `lib/matching.ts` (append after the existing `getMatchesForMusician` function, before the end of file)

**Context for the implementer:** `lib/matching.ts` already exports `jaccard(a: Set<string>, b: Set<string>): number` and imports `haversine` from `@/lib/utils/geo`. Keep reusing them. The existing `EXP_LEVEL_MAP` (BEGINNER=0 … PROFESSIONAL=3) is also in the file — reuse it.

- [ ] **Step 1: Add `TravelRadius`/`LookingFor` imports from Prisma types**

Look at the top of `lib/matching.ts`. It already does:
```ts
import type { ExpLevel } from "@prisma/client";
```

Change it to:
```ts
import type { ExpLevel, LookingFor, TravelRadius } from "@prisma/client";
```

- [ ] **Step 2: Append types + constants + `scoreMusicianPair` at the end of `lib/matching.ts`**

Exact code to append (literal, copy-paste):

```ts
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
  const overlap = jaccard(aIns, bIns);

  const aLF = new Set(a.lookingFor);
  const bLF = new Set(b.lookingFor);
  const bothBandish =
    (aLF.has("BAND") || aLF.has("JAM_SESSION")) &&
    (bLF.has("BAND") || bLF.has("JAM_SESSION"));
  const eitherTeaching = aLF.has("TEACHING") || bLF.has("TEACHING");

  if (bothBandish) {
    // Reward complementary instruments (both have picks, no overlap → 1.0).
    if (aIns.size === 0 || bIns.size === 0) return 0.5;
    return 1 - overlap;
  }
  if (eitherTeaching) {
    // Reward shared instrument (teacher/student want the same tool).
    return overlap;
  }
  return overlap;
}

function scoreExperience(a: MusicianForScoring, b: MusicianForScoring): number {
  const aLevel = EXP_LEVEL_MAP[a.experienceLevel];
  const bLevel = EXP_LEVEL_MAP[b.experienceLevel];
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
  const intent =
    intentA.size === 0 && intentB.size === 0 ? 0.5 : jaccard(intentA, intentB);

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
```

- [ ] **Step 3: Verify type-check passes**

Run: `cd /Users/private/bandmatch/apps/web && pnpm type-check`
Expected: no new TS errors (project must have been clean before).

- [ ] **Step 4: Sanity smoke via throwaway tsx script**

Create `apps/web/scripts/score-smoke.ts` with:

```ts
import { scoreMusicianPair, type MusicianForScoring } from "../lib/matching";

const viewer: MusicianForScoring = {
  userId: "viewer",
  city: "Beograd",
  latitude: 44.8,
  longitude: 20.5,
  experienceLevel: "INTERMEDIATE",
  lookingFor: ["BAND"],
  availableDays: [1, 2, 3],
  travelRadius: "REGIONAL",
  instrumentIds: ["gtr"],
  genreIds: ["rock", "blues"],
};

const perfect: MusicianForScoring = {
  ...viewer,
  userId: "perfect",
  instrumentIds: ["drm"], // complementary: band intent, no overlap
};
const terrible: MusicianForScoring = {
  userId: "terrible",
  city: "Podgorica",
  latitude: 42.4,
  longitude: 19.3,
  experienceLevel: "BEGINNER",
  lookingFor: ["TEACHING"],
  availableDays: [6],
  travelRadius: "CITY_ONLY",
  instrumentIds: ["gtr"],
  genreIds: ["classical"],
};

console.log("perfect:", scoreMusicianPair(viewer, perfect));
console.log("terrible:", scoreMusicianPair(viewer, terrible));
```

Run: `cd /Users/private/bandmatch/apps/web && npx tsx scripts/score-smoke.ts`
Expected: `perfect.score` > 70, `terrible.score` < 30. Delete the script: `rm apps/web/scripts/score-smoke.ts && rmdir apps/web/scripts 2>/dev/null || true`

- [ ] **Step 5: Commit**

```bash
git add apps/web/lib/matching.ts
git commit -m "feat(matching): intent-aware musician↔musician scoring"
```

---

## Task 2: `getMusicianMatchesBatch` helper

**Files:**
- Modify: `lib/matching.ts` (append under the pure-scoring additions from Task 1)

**Context:** Callers (search page, profile page) need scores against the viewer for many candidates. Goal: one DB read for viewer, one DB read for all candidates' relational data. Keep the function pure w.r.t. inputs that are already in hand — it only fetches what it's missing.

- [ ] **Step 1: Append batch helper to `lib/matching.ts`**

```ts
/**
 * Fetch the viewer's musician profile + the requested candidates' musician
 * profiles, then score each candidate against the viewer.
 *
 * Returns a Map keyed by candidate userId. Entries are omitted for candidates
 * that have no musician profile or no onboarding data.
 */
export async function getMusicianMatchesBatch(
  viewerUserId: string,
  candidateUserIds: string[],
): Promise<Map<string, MusicianMatchScore>> {
  if (candidateUserIds.length === 0) return new Map();

  const [viewerUser, candidates] = await Promise.all([
    db.user.findUnique({
      where: { id: viewerUserId },
      include: {
        musicianProfile: {
          include: { instruments: true, genres: true },
        },
      },
    }),
    db.user.findMany({
      where: { id: { in: candidateUserIds } },
      include: {
        musicianProfile: {
          include: { instruments: true, genres: true },
        },
      },
    }),
  ]);

  const viewerProfile = viewerUser?.musicianProfile;
  if (!viewerProfile) return new Map();

  const viewer: MusicianForScoring = {
    userId: viewerUserId,
    city: viewerProfile.city,
    latitude: viewerProfile.latitude,
    longitude: viewerProfile.longitude,
    experienceLevel: viewerProfile.experienceLevel,
    lookingFor: viewerProfile.lookingFor,
    availableDays: viewerProfile.availableDays,
    travelRadius: viewerProfile.travelRadius,
    instrumentIds: viewerProfile.instruments.map((i) => i.instrumentId),
    genreIds: viewerProfile.genres.map((g) => g.genreId),
  };

  const result = new Map<string, MusicianMatchScore>();
  for (const c of candidates) {
    const p = c.musicianProfile;
    if (!p) continue;
    const candidate: MusicianForScoring = {
      userId: c.id,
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
    result.set(c.id, scoreMusicianPair(viewer, candidate));
  }
  return result;
}
```

- [ ] **Step 2: Verify type-check**

Run: `cd /Users/private/bandmatch/apps/web && pnpm type-check`
Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add apps/web/lib/matching.ts
git commit -m "feat(matching): batch helper getMusicianMatchesBatch"
```

---

## Task 3: Surface match scores on search results

**Files:**
- Modify: `app/(app)/pretraga/page.tsx`

**Context:** `SearchTabs` already accepts `matchScores?: Record<string, number>` and forwards to `ResultsGrid`, which passes `matchScore={props.matchScores?.[item.user?.id]}` to `MusicianCard`. We only need to compute the record and pass it.

- [ ] **Step 1: Read the current file header**

Open `apps/web/app/(app)/pretraga/page.tsx`. Note it already imports `auth` and `db`, and awaits `searchMusicians` only when `tab === "musicians"`.

- [ ] **Step 2: Import the batch helper**

Add to the existing imports (alphabetical with the rest):

```ts
import { getMusicianMatchesBatch } from "@/lib/matching";
```

- [ ] **Step 3: Compute scores after `musicianResults` is known**

Replace the body block that currently produces `musicianResults` and directly renders `<SearchTabs>`. After `const musicianResults = tab === "musicians" ? await searchMusicians(searchInput) : null;` add:

```ts
let matchScores: Record<string, number> | undefined;
if (tab === "musicians" && session?.user && musicianResults?.results?.length) {
  const candidateIds = musicianResults.results
    .map((r) => r.user?.id)
    .filter((id): id is string => Boolean(id) && id !== session.user!.id);
  if (candidateIds.length > 0) {
    const scoreMap = await getMusicianMatchesBatch(session.user.id, candidateIds);
    matchScores = Object.fromEntries(
      Array.from(scoreMap.entries()).map(([id, s]) => [id, Math.round(s.score)]),
    );
  }
}
```

Then change the `<SearchTabs ... />` call to pass the new prop:

```tsx
<SearchTabs
  tab={tab}
  musicianResults={musicianResults}
  bandResults={bandResults}
  matchScores={matchScores}
  savedIds={Array.from(savedIds)}
/>
```

- [ ] **Step 4: Confirm shape of `musicianResults.results[].user.id`**

Run: `grep -n "results.*user\|user:.*id" apps/web/actions/search.ts | head`
Expected: find something like `user: { id: ..., name: ... }` confirming the field path.

If the field is named differently (e.g., `userId` directly on the row), adjust `r.user?.id` to the correct path and keep the rest unchanged. Do not rename anything else.

- [ ] **Step 5: Verify type-check**

Run: `pnpm --filter web type-check` (or `cd apps/web && pnpm type-check`)
Expected: no new errors.

- [ ] **Step 6: Manual UI check**

Start dev if not running: `pnpm --filter web dev`
Open `http://localhost:3000/pretraga`, log in, make sure musician cards now show the match bar with a percentage. Cards for the viewer themselves should be absent from `matchScores` (we filtered), so the bar won't render for them — this is the intended no-op path in `MusicianCard`.

- [ ] **Step 7: Commit**

```bash
git add apps/web/app/\(app\)/pretraga/page.tsx
git commit -m "feat(search): show musician match % on result cards"
```

---

## Task 4: MatchCard component on profile detail

**Files:**
- Create: `components/profile/match-card.tsx`
- Modify: `app/(app)/profil/[id]/page.tsx`

**Context:** `app/(app)/profil/[id]/page.tsx` already has `isOwnProfile`, `session`, and `isLoggedIn` computed. We render the match card only when `!isOwnProfile && isLoggedIn` and a score is available. The card goes between the hero and `<ProfileTabs>` (in `space-y-4 pb-12` layout — it naturally sits with gap-4 spacing).

- [ ] **Step 1: Create `components/profile/match-card.tsx`**

Exact file contents:

```tsx
import { Heart, Info, MapPin, Music, Star, UsersRound, Zap } from "lucide-react";
import type { MusicianBreakdown } from "@/lib/matching";

interface MatchCardProps {
  score: number;
  breakdown: MusicianBreakdown;
}

function barColor(score: number) {
  if (score >= 75) return "from-green-500 to-emerald-400";
  if (score >= 50) return "from-amber-500 to-yellow-400";
  return "from-purple-500 to-indigo-400";
}

const FACTORS: {
  key: keyof MusicianBreakdown;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "genre", label: "Žanrovi", icon: Music },
  { key: "intent", label: "Cilj", icon: Zap },
  { key: "location", label: "Lokacija", icon: MapPin },
  { key: "instrument", label: "Instrumenti", icon: Star },
  { key: "experience", label: "Iskustvo", icon: UsersRound },
  { key: "availability", label: "Dostupnost", icon: Heart },
];

export function MatchCard({ score, breakdown }: MatchCardProps) {
  const rounded = Math.round(score);
  return (
    <div className="rounded-2xl bg-card border border-border p-5 md:p-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">Podudaranje sa tvojim profilom</h2>
          <span
            className="text-muted-foreground cursor-help"
            title="Pokazuje koliko vam se poklapaju žanrovi, cilj, lokacija, instrumenti, iskustvo i dostupnost."
          >
            <Info className="h-3.5 w-3.5" />
          </span>
        </div>
        <span className="text-2xl font-bold tabular-nums">{rounded}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden mb-4">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${barColor(rounded)} transition-all duration-500`}
          style={{ width: `${rounded}%` }}
        />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {FACTORS.map(({ key, label, icon: Icon }) => {
          const v = Math.round(breakdown[key] * 100);
          return (
            <div
              key={key}
              className="flex items-center gap-2 rounded-xl bg-secondary/40 border border-border px-3 py-2"
            >
              <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-xs text-muted-foreground flex-1">{label}</span>
              <span className="text-xs font-semibold tabular-nums">{v}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Wire into profile detail page — fetch score**

Open `apps/web/app/(app)/profil/[id]/page.tsx`. Add to the existing lucide/profile imports block a new line:

```ts
import { MatchCard } from "@/components/profile/match-card";
import { getMusicianMatchesBatch, type MusicianMatchScore } from "@/lib/matching";
```

Then extend the `Promise.all` that currently fetches `[user, saved, alreadyReviewed, session]`. After that block, add:

```ts
let matchScore: MusicianMatchScore | null = null;
if (session?.user?.id && session.user.id !== id) {
  const map = await getMusicianMatchesBatch(session.user.id, [id]);
  matchScore = map.get(id) ?? null;
}
```

- [ ] **Step 3: Render `<MatchCard>` between hero and tabs**

Find the JSX section:

```tsx
      {/* ═══════════════ TABS ═══════════════ */}
      <ProfileTabs
```

Insert immediately above it:

```tsx
      {matchScore && !isOwnProfile && (
        <MatchCard score={matchScore.score} breakdown={matchScore.breakdown} />
      )}
```

- [ ] **Step 4: Verify type-check**

Run: `cd apps/web && pnpm type-check`
Expected: no new errors.

- [ ] **Step 5: Manual UI check**

Log in as one demo user, open another demo user's profile — `MatchCard` appears between the hero and the tabs. Own profile shows no card. Logged-out or no-onboarding viewer: no card either (both paths covered by the guards).

- [ ] **Step 6: Commit**

```bash
git add apps/web/components/profile/match-card.tsx apps/web/app/\(app\)/profil/\[id\]/page.tsx
git commit -m "feat(profile): match card on other users' profiles"
```

---

## Task 5: End-to-end smoke

**Files:** (none — verification only)

- [ ] **Step 1: Reset state**

Stop dev if running. Restart: `pnpm --filter web dev`.

- [ ] **Step 2: Walkthrough**

Log in as one of the seeded demo users. Navigate to `/pretraga` — every musician card other than your own shows a match bar with a percentage, and hover reveals the tooltip. Click into another demo user's profile — the `MatchCard` sits above the tabs with per-factor breakdown chips. Click your own profile from the sidebar — no `MatchCard` appears. Log out, open the same profile — no `MatchCard` appears.

- [ ] **Step 3: Edge cases**

- Find a user with `lookingFor = ["TEACHING"]` and a different experience level: confirm the `Iskustvo` chip shows a high % (intent-aware inversion).
- Find a user in a different city with `travelRadius = CITY_ONLY`: confirm `Lokacija` is ≤ 50%.
- A user with no `availableDays`: `Dostupnost` should show 50% (neutral).

- [ ] **Step 4: Commit if any doc or minor fix resulted**

If no changes, skip. Otherwise: `git add -u && git commit -m "chore: smoke fixes for musician matching"`.

---

## Self-Review

- **Spec coverage:** pure scorer (Task 1), batch helper (Task 2), search integration (Task 3), profile card (Task 4), E2E smoke (Task 5). All six weighted factors are implemented in Task 1. Location bump (20 vs earlier 15) is reflected in `MUSICIAN_WEIGHTS`. Intent-awareness covers the two explicit rules (BAND/JAM complementarity, TEACHING sameness / experience inversion).
- **Placeholder scan:** no TBDs, no "handle edge cases" vagaries, every code block is literal.
- **Type consistency:** `MusicianMatchScore`, `MusicianBreakdown`, `MusicianForScoring`, `getMusicianMatchesBatch`, `scoreMusicianPair` are defined in Task 1–2 and only those names are referenced in Tasks 3–4.
