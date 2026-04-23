# Dashboard Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace vanity stat cards + confusing band-admin recommendations with action-oriented sections: inbox strip at top (pending invites / unread messages / new reviews), real peer musician matches, events this week in user's city, and open positions in bands in user's city.

**Architecture:** Four data helpers in existing actions/libs (`lib/matching.ts`, `actions/events.ts`, `actions/band.ts`) plus one small presentational component (`components/dashboard/inbox-strip.tsx`) driven from a rewritten `app/(app)/dashboard/page.tsx`. All data is parallelized via `Promise.all` server-side; child components stay server-rendered except where interactivity forces `"use client"`.

**Tech Stack:** Next.js 15 App Router, Prisma + Neon, TypeScript, Tailwind, lucide-react. Reuses the `getMusicianMatchesBatch` + `MusicianCard` / `MatchCard` primitives added in the preceding matching feature.

---

## File Structure

**Create:**
- `apps/web/components/dashboard/inbox-strip.tsx` — horizontal strip at top of dashboard; renders 0–3 cards (pending invites, unread messages, new reviews). Hides itself when all counts are zero.

**Modify:**
- `apps/web/lib/matching.ts` — add `getRecommendedMusicians(viewerUserId, limit?)` that fetches a candidate pool and returns top N scored musicians.
- `apps/web/actions/events.ts` — add `getUpcomingEventsInCity(city, daysAhead?, limit?)`.
- `apps/web/actions/band.ts` — add `getBandOpeningsInCity(city, userInstrumentIds?, limit?)`.
- `apps/web/app/(app)/dashboard/page.tsx` — rewrite to use the new helpers and layout; remove the 4 stat cards and the "Novo u tvom gradu" section.

**Delete:**
- Nothing (all changes are additive or in-place rewrites).

---

## Task 1: `getRecommendedMusicians` helper

**Files:**
- Modify: `apps/web/lib/matching.ts` — append new helper below `getMusicianMatchesBatch`.

**Context:** `getMusicianMatchesBatch` (added earlier) takes a viewer + candidate ids and returns `Map<userId, MusicianMatchScore>`. This task wraps it with a candidate-fetching layer so callers don't have to hand-roll "find all onboarded users except me, score them, sort by score".

- [ ] **Step 1: Append `getRecommendedMusicians` to `apps/web/lib/matching.ts`**

Open `apps/web/lib/matching.ts`, go to the very end, and append:

```ts
/**
 * Return the top N musicians that match the viewer, sorted by score desc.
 * Candidate pool: up to `candidatePoolSize` onboarded users other than the
 * viewer. Each returned entry bundles the candidate's user record + their
 * musician profile + the score breakdown.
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
    score: number;
    breakdown: MusicianBreakdown;
  }>
> {
  const candidates = await db.user.findMany({
    where: {
      id: { not: viewerUserId },
      musicianProfile: { isNot: null },
    },
    take: candidatePoolSize,
    include: {
      musicianProfile: {
        include: {
          instruments: { include: { instrument: true } },
          genres: { include: { genre: true } },
        },
      },
    },
  });

  if (candidates.length === 0) return [];

  const scoreMap = await getMusicianMatchesBatch(
    viewerUserId,
    candidates.map((c) => c.id),
  );
  if (scoreMap.size === 0) return [];

  const scored = candidates
    .map((c) => {
      const s = scoreMap.get(c.id);
      if (!s || !c.musicianProfile) return null;
      return {
        userId: c.id,
        name: c.name,
        image: c.image,
        createdAt: c.createdAt,
        city: c.musicianProfile.city,
        experienceLevel: c.musicianProfile.experienceLevel,
        instruments: c.musicianProfile.instruments.map((i) => ({
          instrument: { name: i.instrument.name },
          isPrimary: i.isPrimary,
        })),
        genres: c.musicianProfile.genres.map((g) => ({ genre: { name: g.genre.name } })),
        score: s.score,
        breakdown: s.breakdown,
      };
    })
    .filter(<T>(x: T | null): x is T => x !== null);

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
```

- [ ] **Step 2: Type-check**

Run: `cd /Users/private/bandmatch/apps/web && pnpm type-check`
Expected: clean.

- [ ] **Step 3: Sanity smoke**

Create `apps/web/scripts/smoke-recs.ts`:

```ts
import { db } from "../lib/db";
import { getRecommendedMusicians } from "../lib/matching";

async function main() {
  const viewer = await db.user.findFirst({
    where: { musicianProfile: { isNot: null } },
    select: { id: true, name: true },
  });
  if (!viewer) {
    console.log("No onboarded user found");
    return;
  }
  const recs = await getRecommendedMusicians(viewer.id, 6);
  console.log(`Viewer: ${viewer.name} — top ${recs.length} matches:`);
  for (const r of recs) {
    console.log(`  ${r.score.toString().padStart(5)}% ${r.name} (${r.city})`);
  }
}
main().finally(() => db.$disconnect());
```

Run: `cd /Users/private/bandmatch/apps/web && npx tsx --env-file=.env --env-file-if-exists=.env.local scripts/smoke-recs.ts`

Expected: prints ~6 matches with decreasing scores.

Then delete the script: `rm /Users/private/bandmatch/apps/web/scripts/smoke-recs.ts && rmdir /Users/private/bandmatch/apps/web/scripts 2>/dev/null || true`

- [ ] **Step 4: Commit**

```bash
cd /Users/private/bandmatch
git add apps/web/lib/matching.ts
git commit -m "feat(matching): getRecommendedMusicians helper for dashboard"
```

---

## Task 2: `getUpcomingEventsInCity` helper

**Files:**
- Modify: `apps/web/actions/events.ts` — append new export below `getEvents`.

**Context:** `getEvents` in `actions/events.ts` already filters events by city/type/date and only returns future events. We add a variant specialized for "next N days, given city, with creator + rsvp count included for card display".

- [ ] **Step 1: Read the existing `getEvents` function**

Open `apps/web/actions/events.ts` to see how the existing function shapes results (creator include, rsvps count select, orderBy). We'll mimic the shape.

- [ ] **Step 2: Append the new helper**

At the end of `apps/web/actions/events.ts`, append:

```ts
/**
 * Events starting within the next `daysAhead` days, optionally filtered by
 * city (case-insensitive substring match). Returns up to `limit` events with
 * creator + GOING rsvp count included.
 */
export async function getUpcomingEventsInCity(
  city: string | undefined,
  daysAhead = 7,
  limit = 4,
) {
  const now = new Date();
  const until = new Date(now);
  until.setDate(until.getDate() + daysAhead);

  return db.event.findMany({
    where: {
      startsAt: { gte: now, lt: until },
      ...(city ? { city: { contains: city, mode: "insensitive" as const } } : {}),
    },
    orderBy: { startsAt: "asc" },
    take: limit,
    include: {
      creator: { select: { id: true, name: true, image: true } },
      _count: { select: { rsvps: { where: { status: "GOING" } } } },
    },
  });
}
```

- [ ] **Step 3: Type-check**

`cd /Users/private/bandmatch/apps/web && pnpm type-check` — clean.

- [ ] **Step 4: Commit**

```bash
cd /Users/private/bandmatch
git add apps/web/actions/events.ts
git commit -m "feat(events): getUpcomingEventsInCity helper for dashboard"
```

---

## Task 3: `getBandOpeningsInCity` helper

**Files:**
- Modify: `apps/web/actions/band.ts` — append new export at end.

**Context:** Each `Band` has a `BandInstrumentNeed[]`. A "band opening" = a band whose `instrumentNeeds` is non-empty. We want the ones in the viewer's city; if the viewer's primary instrument matches one of the needs, bubble those to the top.

- [ ] **Step 1: Append helper**

At the end of `apps/web/actions/band.ts`, append:

```ts
/**
 * Bands in `city` (case-insensitive) that have at least one open instrument
 * need. If `userInstrumentIds` is provided, bands matching at least one of
 * those instruments are returned first.
 */
export async function getBandOpeningsInCity(
  city: string | undefined,
  userInstrumentIds: string[] = [],
  limit = 4,
) {
  if (!city) return [];

  const bands = await db.band.findMany({
    where: {
      city: { contains: city, mode: "insensitive" as const },
      instrumentNeeds: { some: {} },
    },
    include: {
      genres: { include: { genre: true } },
      instrumentNeeds: { include: { instrument: true } },
      _count: { select: { members: true } },
    },
    take: limit * 3, // over-fetch so we can re-rank before slicing
  });

  const userSet = new Set(userInstrumentIds);
  const ranked = bands
    .map((b) => ({
      band: b,
      matchingNeeds: b.instrumentNeeds.filter((n) => userSet.has(n.instrumentId)).length,
    }))
    .sort((a, b) => b.matchingNeeds - a.matchingNeeds);

  return ranked.slice(0, limit);
}
```

- [ ] **Step 2: Type-check**

`cd /Users/private/bandmatch/apps/web && pnpm type-check` — clean.

- [ ] **Step 3: Commit**

```bash
cd /Users/private/bandmatch
git add apps/web/actions/band.ts
git commit -m "feat(band): getBandOpeningsInCity helper for dashboard"
```

---

## Task 4: `InboxStrip` presentational component

**Files:**
- Create: `apps/web/components/dashboard/inbox-strip.tsx`

**Context:** A horizontal row of up to 3 cards — pending invites, unread messages, new reviews. Each card is a `<Link>` to the relevant page. Renders nothing when all three counts are zero. Icons/colors per type for visual distinction.

- [ ] **Step 1: Create the component file**

Full contents of `apps/web/components/dashboard/inbox-strip.tsx`:

```tsx
import { MessageCircle, Star, UserPlus } from "lucide-react";
import Link from "next/link";

interface InboxStripProps {
  pendingInvitesCount: number;
  unreadMessagesCount: number;
  newReviewsCount: number;
}

interface InboxItem {
  count: number;
  label: string;
  labelPlural: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  border: string;
}

export function InboxStrip({
  pendingInvitesCount,
  unreadMessagesCount,
  newReviewsCount,
}: InboxStripProps) {
  const items: InboxItem[] = [
    {
      count: pendingInvitesCount,
      label: "pozivnica u bend",
      labelPlural: "pozivnica u bendove",
      href: "/pozivnice",
      icon: UserPlus,
      accent: "text-primary",
      border: "border-primary/30 hover:border-primary/60",
    },
    {
      count: unreadMessagesCount,
      label: "nova poruka",
      labelPlural: "novih poruka",
      href: "/poruke",
      icon: MessageCircle,
      accent: "text-green-400",
      border: "border-green-500/30 hover:border-green-500/60",
    },
    {
      count: newReviewsCount,
      label: "nova recenzija",
      labelPlural: "novih recenzija",
      href: "/profil/me",
      icon: Star,
      accent: "text-amber-400",
      border: "border-amber-500/30 hover:border-amber-500/60",
    },
  ].filter((i) => i.count > 0);

  if (items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {items.map(({ count, label, labelPlural, href, icon: Icon, accent, border }) => (
        <Link
          key={href}
          href={href}
          className={`rounded-2xl bg-card border ${border} p-4 flex items-center gap-3 transition-colors`}
        >
          <div className={`shrink-0 w-10 h-10 rounded-xl bg-secondary/50 flex items-center justify-center ${accent}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">
              <span className={accent}>{count}</span>{" "}
              {count === 1 ? label : labelPlural}
            </p>
            <p className="text-xs text-muted-foreground">Klikni da vidiš</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

`cd /Users/private/bandmatch/apps/web && pnpm type-check` — clean.

- [ ] **Step 3: Commit**

```bash
cd /Users/private/bandmatch
git add apps/web/components/dashboard/inbox-strip.tsx
git commit -m "feat(dashboard): InboxStrip component"
```

---

## Task 5: Rewrite `dashboard/page.tsx`

**Files:**
- Modify: `apps/web/app/(app)/dashboard/page.tsx` — full rewrite.

**Context:** Removes the 4 stat cards, removes "Novo u tvom gradu", replaces `getMatchesForMusician` with the new peer matching. Adds InboxStrip, "Događaji u tvom gradu ove nedelje", and "Otvoreni poslovi u bendovima u {city}" sections. Keeps the profile-completeness hint (only when no media) and "Moji bendovi" section.

- [ ] **Step 1: Replace the file contents**

Overwrite `apps/web/app/(app)/dashboard/page.tsx` with:

```tsx
import { Calendar, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyBands } from "@/actions/band";
import { getBandOpeningsInCity } from "@/actions/band";
import { getPendingInvites } from "@/actions/band-invite";
import { getUpcomingEventsInCity } from "@/actions/events";
import { InboxStrip } from "@/components/dashboard/inbox-strip";
import { MusicianCard } from "@/components/profile/musician-card";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getRecommendedMusicians } from "@/lib/matching";

const EVENT_TYPE_LABELS: Record<string, string> = {
  JAM_SESSION: "Jam Session",
  REHEARSAL: "Proba",
  GIG: "Svirka",
  AUDITION: "Audicija",
  WORKSHOP: "Radionica",
};

const EVENT_TYPE_BADGE: Record<string, string> = {
  JAM_SESSION: "bg-accent/20 text-accent",
  GIG: "bg-primary/20 text-primary",
  REHEARSAL: "bg-blue-500/20 text-blue-500",
  AUDITION: "bg-[#e7c021]/20 text-[#e7c021]",
  WORKSHOP: "bg-orange-500/20 text-orange-500",
};

const GENRE_COLORS: string[] = [
  "bg-purple-500/20 text-purple-300",
  "bg-pink-500/20 text-pink-300",
  "bg-blue-500/20 text-blue-300",
  "bg-emerald-500/20 text-emerald-300",
  "bg-amber-500/20 text-amber-300",
  "bg-rose-500/20 text-rose-300",
];

function genreColor(index: number): string {
  return GENRE_COLORS[index % GENRE_COLORS.length];
}

function formatEventDate(date: Date) {
  return new Date(date).toLocaleDateString("sr-Latn", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatEventTime(date: Date) {
  return new Date(date).toLocaleTimeString("sr-Latn", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    include: {
      musicianProfile: {
        include: { instruments: true },
      },
      media: { select: { id: true }, take: 1 },
    },
  });

  if (!user) redirect("/prijava");
  if (!user.musicianProfile) redirect("/onboarding");

  const userId = user.id;
  const myCity = user.musicianProfile.city;
  const myInstrumentIds = user.musicianProfile.instruments.map((i) => i.instrumentId);
  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

  const [
    recommendations,
    upcomingEvents,
    bandOpenings,
    myBands,
    pendingInvites,
    unreadMessagesCount,
    newReviewsCount,
  ] = await Promise.all([
    getRecommendedMusicians(userId, 6),
    getUpcomingEventsInCity(myCity, 7, 4),
    getBandOpeningsInCity(myCity, myInstrumentIds, 4),
    getMyBands(),
    getPendingInvites(),
    (async () => {
      const userConvs = await db.conversationParticipant.findMany({
        where: { userId },
        select: { conversationId: true, lastReadAt: true },
      });
      if (userConvs.length === 0) return 0;
      const counts = await Promise.all(
        userConvs.map((c) =>
          db.message.count({
            where: {
              conversationId: c.conversationId,
              senderId: { not: userId },
              createdAt: { gt: c.lastReadAt ?? new Date(0) },
            },
          }),
        ),
      );
      return counts.reduce((sum, x) => sum + x, 0);
    })(),
    db.review.count({
      where: { reviewedId: userId, createdAt: { gte: twoWeeksAgo } },
    }),
  ]);

  const hasMedia = user.media.length > 0;

  return (
    <div className="space-y-10 pb-12">
      {/* Welcome */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
          Dobrodošao, <span className="text-accent">{user.name}</span>! 👋
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Pogledaj šta te čeka — nove prilike, događaji u tvom gradu i tvoji bendovi.
        </p>
      </div>

      {/* Inbox strip (conditional) */}
      <InboxStrip
        pendingInvitesCount={pendingInvites.length}
        unreadMessagesCount={unreadMessagesCount}
        newReviewsCount={newReviewsCount}
      />

      {/* Profile completeness hint */}
      {!hasMedia && (
        <div className="rounded-2xl border-2 border-dashed border-border bg-card/50 p-6">
          <div className="flex items-start gap-3">
            <span className="text-2xl">📸</span>
            <div>
              <p className="text-sm text-muted-foreground">
                Tvoj profil nema medijski sadržaj. Dodaj slike, audio ili video da bi privukao više
                pažnje.
              </p>
              <Link
                href="/profil/izmeni"
                className="inline-flex items-center mt-3 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
              >
                Dopuni profil &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Recommended musicians (peer match) */}
      {recommendations.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-primary">Preporučeni muzičari</h2>
            <Link
              href="/pretraga"
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
            >
              Vidi sve &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommendations.map((r) => (
              <MusicianCard
                key={r.userId}
                user={{
                  id: r.userId,
                  name: r.name,
                  image: r.image,
                  createdAt: r.createdAt,
                }}
                city={r.city}
                experienceLevel={r.experienceLevel}
                instruments={r.instruments}
                genres={r.genres}
                matchScore={Math.round(r.score)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Events this week in my city */}
      {upcomingEvents.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-primary">
              Događaji ove nedelje{myCity ? ` u ${myCity}` : ""}
            </h2>
            <Link
              href="/dogadjaji"
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
            >
              Vidi sve &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {upcomingEvents.map((e) => (
              <Link key={e.id} href={`/dogadjaji/${e.id}`}>
                <div className="group rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40 h-full space-y-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${EVENT_TYPE_BADGE[e.type] ?? ""}`}
                  >
                    {EVENT_TYPE_LABELS[e.type] ?? e.type}
                  </span>
                  <p className="font-semibold text-sm leading-snug line-clamp-2">{e.title}</p>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>
                      {formatEventDate(e.startsAt)} · {formatEventTime(e.startsAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {e.city}
                    </span>
                    <span>{e._count.rsvps} dolazi</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Moji bendovi */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-primary">Moji bendovi</h2>
          <Link
            href="/bend"
            className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
          >
            Vidi sve &rarr;
          </Link>
        </div>
        {myBands.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {myBands.map((band) => (
              <Link key={band.id} href={`/bend/${band.id}`}>
                <div className="group rounded-2xl border border-border bg-card p-4 space-y-3 transition-colors hover:border-primary/40 h-full">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white font-bold text-lg">
                      {band.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{band.name}</p>
                      <p className="text-xs text-muted-foreground">{band.city}</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Users className="h-3.5 w-3.5" /> {band._count.members}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {band.genres.slice(0, 3).map((g, i) => (
                      <span
                        key={i}
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${genreColor(i)}`}
                      >
                        {g.genre.name}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-border bg-card/50 p-8 text-center">
            <p className="text-muted-foreground mb-4">Nemaš još nijedan bend.</p>
            <Link
              href="/bend/novi"
              className="inline-flex items-center px-6 py-2.5 rounded-xl bg-accent text-accent-foreground font-semibold hover:opacity-90 transition-opacity"
            >
              Kreiraj svoj prvi bend
            </Link>
          </div>
        )}
      </section>

      {/* Band openings in my city */}
      {bandOpenings.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-primary">
            Otvoreni poslovi u bendovima{myCity ? ` u ${myCity}` : ""}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {bandOpenings.map(({ band }) => (
              <Link key={band.id} href={`/bend/${band.id}`}>
                <div className="group rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40 h-full space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold truncate">{band.name}</p>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {band._count.members} članova
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{band.city}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {band.instrumentNeeds.slice(0, 4).map((n) => (
                      <span
                        key={n.id}
                        className="text-xs font-medium bg-primary/15 text-primary rounded-full px-2.5 py-0.5"
                      >
                        Traži: {n.instrument.name}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

`cd /Users/private/bandmatch/apps/web && pnpm type-check` — clean. If the `getBandOpeningsInCity` import errors because it's a re-import alongside `getMyBands`, collapse to a single line: `import { getBandOpeningsInCity, getMyBands } from "@/actions/band";`

- [ ] **Step 3: Commit**

```bash
cd /Users/private/bandmatch
git add apps/web/app/\(app\)/dashboard/page.tsx
git commit -m "feat(dashboard): redesign — inbox strip, peer matches, events, band openings"
```

---

## Task 6: End-to-end smoke

**Files:** (none; verification only)

- [ ] **Step 1: Run dev server**

`pnpm --filter web dev` (or `cd apps/web && pnpm dev`)

- [ ] **Step 2: Manual walkthrough**

Log in as a seeded demo user (`demo1@bandmatch.test` / `Demo123!`).

Navigate to `/dashboard`. Verify:
- Header greeting shows the user's name.
- InboxStrip at top: if user has no pending invites, no unread messages, and no recent reviews → strip is hidden. If any > 0 → the relevant card appears with a link.
- "Preporučeni muzičari" section: shows up to 6 peer matches, each with a match bar. No band-admin confusion.
- "Događaji ove nedelje": shows events starting in the next 7 days in the user's city (Beograd for demo1). If none → section hidden.
- "Moji bendovi": unchanged behavior — shows bands the user is in, or empty-state CTA.
- "Otvoreni poslovi u bendovima": bands in Beograd with `instrumentNeeds`; if none → section hidden.
- No "Novo u tvom gradu" section any more.
- No 4 stat cards any more.

- [ ] **Step 3: Edge cases**

- Demo user in a small city (`demo9@bandmatch.test` in Niš, for example): "Događaji" and "Otvoreni poslovi" sections will likely show only 1–2 items; both should still render.
- User with no onboarding: middleware should redirect to `/onboarding`; `/dashboard` should be unreachable with an incomplete profile.

- [ ] **Step 4: Commit if any doc or polish fix emerges**

If everything passes cleanly, nothing to commit for this task. Otherwise: `git add -u && git commit -m "chore(dashboard): smoke fixes"`.

---

## Self-Review

**1. Spec coverage:**
- InboxStrip (Task 4) → pending invites + unread messages + new reviews ✓
- Peer matches (Task 1 + dashboard wire-up in Task 5) ✓
- Events this week in city (Task 2 + wire-up in Task 5) ✓
- Band openings in city (Task 3 + wire-up in Task 5) ✓
- Keep profile completeness hint + Moji bendovi ✓
- Remove 4 stat cards and "Novo u gradu" section ✓

**2. Placeholder scan:** no "TBD", no "handle edge cases", every code block is complete. Types + function signatures match between definition sites and call sites.

**3. Type consistency:**
- `getRecommendedMusicians` return row contains `userId`, `name`, `image`, `city`, `experienceLevel`, `instruments`, `genres`, `score`, `breakdown` — call site in dashboard uses exactly those fields and maps to `MusicianCard` props.
- `getUpcomingEventsInCity` returns rows with `creator` + `_count.rsvps`; dashboard reads `e.type`, `e.title`, `e.startsAt`, `e.city`, `e._count.rsvps` — consistent.
- `getBandOpeningsInCity` returns `{ band, matchingNeeds }` shape; dashboard destructures `{ band }` and uses `band.name`, `band.city`, `band.instrumentNeeds`, `band._count.members` — consistent.
- `InboxStripProps` = `{ pendingInvitesCount, unreadMessagesCount, newReviewsCount }` — dashboard passes exactly those.
