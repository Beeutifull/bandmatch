# Performance Quick Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Brzi performance win-ovi bez arhitekturnih promena — Socket.io websocket-only, DB indeks na city, in-memory cache za reference tabele (genres/instruments), paralelizacija dashboard query-a.

**Architecture:**
- **Socket.io transport:** klijent šalje `transports: ["websocket"]` da preskoči polling fallback (~1s na page load)
- **DB indeksi:** btree `@@index([city])` na `MusicianProfile` i `Band` modelima
- **Reference cache:** `unstable_cache` (Next.js native) wrap oko `getGenres`/`getInstruments` sa 5 min revalidate + tag za invalidaciju
- **Dashboard paralelizacija:** 4 nezavisna chain-a (matches+profiles, conversations+unread, newInCity, myBands) u `Promise.all` nakon user fetch-a; interno `getMatchesForMusician` paraleluje svoja 2 query-ja

**Tech Stack:** Existing — Next.js 15 (unstable_cache), Prisma 7 (@@index), Socket.io, TypeScript.

**Scope:**
- 5 kodnih izmena (4 fajla + schema migracija)
- Nema novih zavisnosti
- Nema schema drift-a osim dodavanja indeksa

**Non-goals (iz spec-a, zasebno):**
- ~~QF2 Font preload~~ — **skip**: `next/font/google` već automatski preload-uje (provereno u audit-u)
- ~~QF6 Next.js build mode~~ — **blokiran**: `pnpm build` crven zbog 11 `any` tipova (Stage 3 fix)
- Trigram index za `contains` search — flag za Phase 6
- PgBouncer / Redis / CDN — flag za Phase 6

---

## File Structure

**Modify:**
- `apps/web/lib/socket-client.ts` — dodaj `transports: ["websocket"]`
- `apps/web/prisma/schema.prisma` — dodaj `@@index([city])` na `MusicianProfile` i `Band`
- `apps/web/actions/profile.ts` — wrap `getGenres` / `getInstruments` sa `unstable_cache`
- `apps/web/lib/matching.ts` — paraleluj 2 interna query-ja u `getMatchesForMusician`
- `apps/web/app/(app)/dashboard/page.tsx` — refaktor u 4 paralelna chain-a

**Create:**
- Nova Prisma migracija (npr. `prisma migrate dev --name city_indexes`)

---

## Task 1: Socket.io websocket-only transport

**Files:**
- Modify: `apps/web/lib/socket-client.ts`

- [ ] **Step 1: Dodati transports option**

Trenutni fajl (redovi 7-18):

```tsx
export function getSocket(): Socket {
  if (!socket) {
    socket = io({
      path: "/api/socketio",
      autoConnect: true,
    });
  }
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}
```

Zameniti sa:

```tsx
export function getSocket(): Socket {
  if (!socket) {
    socket = io({
      path: "/api/socketio",
      autoConnect: true,
      transports: ["websocket"],
    });
  }
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}
```

**Key detail:** Eliminiše HTTP polling fallback chain (3-4 requests pre nego što Socket.io upgrade-uje na WebSocket). Server (`custom-server.ts`) već prihvata sve transporte — ne treba promena na serveru.

**Trade-off:** Ako nekada korisnik ima proxy / firewall koji blokira WebSocket, konekcija će pasti umesto da fallback-uje na polling. Za BandMatch MVP — websocket-only je standard i prihvatljiv.

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 2: DB indeksi na city

**Files:**
- Modify: `apps/web/prisma/schema.prisma`
- Create: nova migracija pod `apps/web/prisma/migrations/`

- [ ] **Step 1: Dodati @@index na MusicianProfile**

U `schema.prisma`, pronaći `model MusicianProfile` (oko reda 91). Pre zatvarajuće `}` i `@@map("musician_profile")` (red 112), dodati:

```prisma
  @@index([city])
```

Kompletan blok na kraju modela postaje:

```prisma
  @@index([city])
  @@map("musician_profile")
}
```

- [ ] **Step 2: Dodati @@index na Band**

Isto tako, pronaći `model Band` (oko reda 431). Pre zatvarajuće `}` i `@@map("band")` (oko reda 457), dodati:

```prisma
  @@index([city])
```

- [ ] **Step 3: Pokrenuti migraciju**

```bash
cd /Users/private/bandmatch/apps/web && pnpm prisma migrate dev --name city_indexes
```

Expected: migracija kreirana u `prisma/migrations/TIMESTAMP_city_indexes/migration.sql`. SQL treba da bude:

```sql
CREATE INDEX "musician_profile_city_idx" ON "musician_profile"("city");
CREATE INDEX "band_city_idx" ON "band"("city");
```

**Napomena o `mode: "insensitive"` pretrazi:** btree indeks na `city` će ubrzati tačne match-eve i `startsWith`, ali ne **ubrzava** `contains` pretragu kada je `mode: "insensitive"`. Za potpuni speedup potreban je **trigram index** (`CREATE INDEX ... USING gin (city gin_trgm_ops)`) što zahteva `CREATE EXTENSION pg_trgm;`. To je flagged za Phase 6 — u MVP-u btree pokriva dovoljno slučajeva (tačni grad match-evi).

- [ ] **Step 4: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 3: unstable_cache za genres/instruments

**Files:**
- Modify: `apps/web/actions/profile.ts`

- [ ] **Step 1: Dodati unstable_cache import i wrapper**

Na vrhu fajla, naći postojeće importe i dodati:

```ts
import { unstable_cache } from "next/cache";
```

Trenutni kod (redovi 105-111):

```ts
export async function getGenres() {
  return db.genre.findMany({ orderBy: { name: "asc" } });
}

export async function getInstruments() {
  return db.instrument.findMany({ orderBy: { category: "asc" } });
}
```

Zameniti sa:

```ts
const GENRES_CACHE_TTL_SECONDS = 5 * 60;
const INSTRUMENTS_CACHE_TTL_SECONDS = 5 * 60;

const cachedGenres = unstable_cache(
  async () => db.genre.findMany({ orderBy: { name: "asc" } }),
  ["genres:all"],
  { revalidate: GENRES_CACHE_TTL_SECONDS, tags: ["genres"] },
);

const cachedInstruments = unstable_cache(
  async () => db.instrument.findMany({ orderBy: { category: "asc" } }),
  ["instruments:all"],
  { revalidate: INSTRUMENTS_CACHE_TTL_SECONDS, tags: ["instruments"] },
);

export async function getGenres() {
  return cachedGenres();
}

export async function getInstruments() {
  return cachedInstruments();
}
```

**Key details:**
- `unstable_cache` je native Next.js 15 primitive — deduplikuje pozive, cache-uje rezultat per-instance (ne deli između pod-ova u multi-instance deploy-u; to je OK za MVP)
- `["genres:all"]` / `["instruments:all"]` su cache key-evi (moraju biti jedinstveni)
- `revalidate: 300` sekundi = 5 minuta. Podaci su immutabilni pa bi i duže bilo OK, ali 5 min drži rizik od stale cache-a minimalnim ako se sutra doda admin panel
- `tags: ["genres"]` / `["instruments"]` — za buduću `revalidateTag("genres")` invalidaciju (npr. kad admin doda novi žanr)
- Wrapper je definisan izvan exportovanih funkcija (module scope) — bitno jer `unstable_cache` mora biti kreiran jednom, ne per-poziv

**"use server" direktiva:** na vrhu fajla već postoji. Module-level const-ovi su OK (ne exportuju se; server actions su samo funkcije).

- [ ] **Step 2: Verifikovati da file-level "use server" nije narušen**

```bash
cd /Users/private/bandmatch/apps/web && head -5 actions/profile.ts
```

Expected: prvi red je `"use server";`. Module-level const-ovi su dozvoljeni jer se ne exportuju — samo exportovane funkcije postaju server actions.

- [ ] **Step 3: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 4: Paralelizacija u getMatchesForMusician

**Files:**
- Modify: `apps/web/lib/matching.ts`

- [ ] **Step 1: Zameniti sekvencijalne await-ove sa Promise.all**

Pronaći `getMatchesForMusician` (red 75). Trenutni kod (redovi 79-93):

```ts
const musician = await db.musicianProfile.findUnique({
  where: { id: musicianProfileId },
  include: { instruments: true, genres: true },
});

if (!musician) return [];

const bands = await db.band.findMany({
  include: {
    genres: true,
    instrumentNeeds: true,
    members: true,
  },
  take: 200,
});
```

Zameniti sa:

```ts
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
```

**Trade-off:** Ako `musician` ne postoji (retko — normalno profil postoji), uzalud smo pokrenuli `bands` query. Prihvatljivo jer je hot path musician postoji. Sačuvamo ~100-200ms u hot path-u po pozivu.

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 5: Paralelizacija dashboard query-a

**Files:**
- Modify: `apps/web/app/(app)/dashboard/page.tsx`

- [ ] **Step 1: Refaktor u 4 paralelna chain-a**

Pronaći blok od reda 88 do reda 159 (posle `if (!hasProfile) return (...)` i pre `const hasMedia = ...`). Trenutno: serial `await`-ovi za matches → matchProfiles → conversations → unreadCount → newInCity → myBands.

**Zameniti celokupan blok (redovi 88-159) sa:**

```tsx
// Parallel: 4 nezavisna chain-a nakon user fetch-a
const myCity = user.musicianProfile?.city;
const userId = session.user.id;
const profileId = user.musicianProfile?.id;

const [
  { matches, matchProfiles },
  { unreadCount },
  newInCity,
  myBands,
] = await Promise.all([
  // Chain A: matches → match profiles
  (async () => {
    const matches = profileId ? await getMatchesForMusician(profileId, 6) : [];
    const matchUserIds = matches.map((m) => m.userId);
    const matchProfiles =
      matchUserIds.length > 0
        ? await db.user.findMany({
            where: { id: { in: matchUserIds } },
            include: {
              musicianProfile: {
                include: {
                  instruments: { include: { instrument: true } },
                  genres: { include: { genre: true } },
                },
              },
            },
          })
        : [];
    return { matches, matchProfiles };
  })(),

  // Chain B: conversations → per-conversation unread counts → sum
  (async () => {
    const userConversations = await db.conversationParticipant.findMany({
      where: { userId },
      select: { conversationId: true, lastReadAt: true },
    });
    if (userConversations.length === 0) return { unreadCount: 0 };
    const counts = await Promise.all(
      userConversations.map((conv) =>
        db.message.count({
          where: {
            conversationId: conv.conversationId,
            senderId: { not: userId },
            createdAt: { gt: conv.lastReadAt ?? new Date(0) },
          },
        }),
      ),
    );
    return { unreadCount: counts.reduce((sum, c) => sum + c, 0) };
  })(),

  // Chain C: new in city
  (async () =>
    myCity
      ? db.user.findMany({
          where: {
            id: { not: userId },
            musicianProfile: {
              city: { equals: myCity, mode: "insensitive" },
            },
          },
          include: {
            musicianProfile: {
              include: { genres: { include: { genre: true } } },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 4,
        })
      : [])(),

  // Chain D: my bands
  getMyBands(),
]);

// Build lookup + sort (unchanged logic, moved outside Promise.all)
const profileMap = new Map(matchProfiles.map((p) => [p.id, p]));
const sortedMatchProfiles = matches
  .map((m) => ({ ...m, profile: profileMap.get(m.userId) }))
  .filter((m) => m.profile);
```

**Key details:**
- 4 chain-a teku paralelno. Svaki chain je async IIFE koji zadržava internu serialnu logiku gde postoji dependency.
- `matches` i `matchProfiles` destruktirani iz chain A; `unreadCount` iz chain B; `newInCity` i `myBands` direktno.
- `profileMap` i `sortedMatchProfiles` ostaju IZVAN `Promise.all` — ne uvode dodatni RTT.
- `userConversations` nije više eksportovan iz chain B — koristi se samo interno za brojanje. Ako je negde dalje u page.tsx potreban, vrati ga zajedno sa unreadCount: `return { userConversations, unreadCount };`.

**Očekivani dobitak:** ~300-600ms na Neon (4 nezavisna chain-a paralelno umesto sekvencijalno).

- [ ] **Step 2: Proveriti da se `userConversations` ne koristi dalje u page.tsx**

```bash
cd /Users/private/bandmatch/apps/web && grep -n "userConversations" "app/(app)/dashboard/page.tsx"
```

Ako je jedini match u refaktorisanom bloku (unutar chain-a B), OK — ne koristi se dalje. Ako postoji još pojava, vraćati ga iz chain-a B.

- [ ] **Step 3: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

- [ ] **Step 4: Smoke test render**

Otvoriti `/dashboard` u dev modu (`pnpm dev`). Potvrditi da se stranica renderuje identično pre/posle: 4 stats kartice, recommendations, my bands, new in city sekcije sve prisutne.

---

## Task 6: Finalna verifikacija + commit + push

- [ ] **Step 1: Full type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: exit 0.

- [ ] **Step 2: Verifikacija migracije**

```bash
cd /Users/private/bandmatch/apps/web && ls prisma/migrations/ | tail -3
```

Expected: najnovija migracija sadrži `city_indexes` ili sličan naziv.

- [ ] **Step 3: Grep provere**

```bash
cd /Users/private/bandmatch/apps/web && grep -n "transports:" lib/socket-client.ts
```
Expected: 1 match sa `["websocket"]`.

```bash
cd /Users/private/bandmatch/apps/web && grep -c "unstable_cache" actions/profile.ts
```
Expected: bar 3 (1 import + 2 wrap-a).

```bash
cd /Users/private/bandmatch/apps/web && grep -n "@@index\[city\]\|@@index(\[city\])" prisma/schema.prisma
```
Expected: 2 match-a (MusicianProfile + Band).

```bash
cd /Users/private/bandmatch/apps/web && grep -c "Promise.all" "app/(app)/dashboard/page.tsx"
```
Expected: bar 2 (glavni Promise.all + unread counts već postoji, ako je zadržan interni).

- [ ] **Step 4: Stage & commit**

```bash
cd /Users/private/bandmatch && git add \
  apps/web/lib/socket-client.ts \
  apps/web/prisma/schema.prisma \
  apps/web/prisma/migrations \
  apps/web/actions/profile.ts \
  apps/web/lib/matching.ts \
  "apps/web/app/(app)/dashboard/page.tsx"
git status --short
```

- [ ] **Step 5: Feature commit**

```bash
cd /Users/private/bandmatch && git commit -m "$(cat <<'EOF'
perf: quick fixes — websocket-only, city index, reference cache, dashboard parallel

- socket-client: transports: ["websocket"] — eliminiše polling fallback chain (~1s na page load)
- schema: @@index([city]) na MusicianProfile i Band + migracija (btree; trigram za contains search flagged za Phase 6)
- profile actions: unstable_cache wrap oko getGenres/getInstruments (TTL 5min, tag-ovi "genres"/"instruments" za buduću invalidaciju)
- matching: paraleluj musicianProfile.findUnique + band.findMany u getMatchesForMusician (~100-200ms win)
- dashboard: 4 paralelna chain-a (matches+profiles, conversations+unread, newInCity, myBands) umesto sekvencijalnih await-ova (~300-600ms win)

Skip: font preload (next/font/google već handluje), build mode (blokiran do Stage 3 jer 11 any tipova ruši build).
EOF
)"
```

NO Co-Authored-By.

- [ ] **Step 6: Push feature + commit plan doc**

```bash
cd /Users/private/bandmatch && git push origin main
cd /Users/private/bandmatch && git add docs/superpowers/plans/2026-04-12-performance-quick-fixes.md
git commit -m "docs: add performance quick fixes plan"
git push origin main
```

---

## Self-Review Checklist

- [x] Socket.io: websocket-only; server strana prihvata to transparentno
- [x] DB indeksi: btree na city (MusicianProfile + Band); migracija generisana
- [x] unstable_cache: module-scope definisan, wrapped getGenres/getInstruments, TTL 5 min, tag-ovi za buduću invalidaciju
- [x] Matching: Promise.all za interna 2 query-ja; guard `if (!musician) return []` ostaje posle destruktira
- [x] Dashboard: 4 paralelna chain-a; dependency između matches → matchProfiles i conversations → unreadCount održan interno u chain-u
- [x] Font preload: SKIP (next/font/google automatski preload)
- [x] Build mode: SKIP (blokiran Stage 3)

---

## Follow-ups za Phase 6

1. **Trigram index (`pg_trgm`)** za `contains` search ubrzanje — ne Prisma native, traži `prisma db execute` ili Prisma Migrate `unsupported` field
2. **Local PostgreSQL** umesto Neon — 100x brže query-je
3. **Redis cache** za matching results — eliminiše 200-400ms po dashboard-u
4. **CDN (Cloudflare)** za statičke resurse
5. **PgBouncer** connection pooling
6. **ISR** (Incremental Static Regeneration) za landing / school pages
7. **tokenVersion** za session invalidation (flagged iz Stage 1 review-a)

---

*Created: 2026-04-12*
*Status: Spreman za izvršavanje*
