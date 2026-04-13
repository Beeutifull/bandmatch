# Stage 4 — Code Quality Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Odblokirati `pnpm build`, postaviti Biome + Knip alate, eliminisati `any` i `console.log` u produkcijskom kodu, ekstraktovati zajedničke utilitije, i zatvoriti follow-up-ove iz Stage 1–3 review-a (tokenVersion, email case migracija, audit log).

**Architecture:** Čistimo kod u 5 faza: najpre odblokiramo produkcijski build (tipovi), onda tooling (Biome/Knip), onda dedup util-a (geo, MEDIA_LIMITS), onda security hardening (tokenVersion, audit log), onda sitne cleanup-e iz prethodnih review-a. TDD je eksplicitno isključen (user preference), ali svaka faza završava verifikacijom.

**Tech Stack:** Biome, Knip, TypeScript strict, Prisma, next-auth v5.

**Ne-TDD pristup:** Po zahtevu korisnika (`feedback_workflow.md`), ne pišemo testove. Svaki task verifikujemo sa `pnpm type-check` + `pnpm build` + `pnpm lint`.

---

## Scope Overview

**Blokirano:** `pnpm build` zbog 9 `any` error-a (dashboard 2, band-form 3, notification-bell 3, lib/socket 1).

**Iz Stage 1–3 review follow-up-a:**
- tokenVersion + JWT check za session invalidation
- Email case normalization migracija
- SecurityEvent audit log
- Dedupe 3 izvora MEDIA_LIMITS
- Tipizovati `(global as any).__io`
- useEffect sync za `order` state u MediaShowcaseEditor
- deletePhysicalFiles order (files posle DB delete-a)

---

## File Structure

**New files:**
- `apps/web/lib/utils/geo.ts` — shared haversine
- `apps/web/biome.json` — Biome config
- `apps/web/knip.config.ts` — Knip config
- `apps/web/types/socket.ts` — SocketIOServer global augmentation
- `apps/web/lib/security-events.ts` — audit log helper
- `apps/web/prisma/migrations/<timestamp>_stage4_security/migration.sql`

**Modified files:**
- `apps/web/lib/socket.ts` — replace `any`
- `apps/web/custom-server.ts` — replace `any`
- `apps/web/app/(app)/dashboard/page.tsx` — replace `any` (2)
- `apps/web/components/band/band-form.tsx` — replace `any` (3)
- `apps/web/components/layout/notification-bell.tsx` — replace `any` (3), fix `isPending` unused
- `apps/web/components/search/search-tabs.tsx` — remove eslint-disable, type properly
- `apps/web/components/search/results-grid.tsx` — remove eslint-disable, type properly
- `apps/web/actions/search.ts` — remove `any` on orderBy
- `apps/web/lib/matching.ts` — delete local haversine, import shared
- `apps/web/components/profile/media-showcase-editor.tsx` — import MAX_ iz validators, useEffect sync
- `apps/web/lib/validators.ts` — MEDIA_LIMITS jedini izvor
- `apps/web/actions/media.ts` — reorder deletePhysicalFiles after DB commit
- `apps/web/prisma/schema.prisma` — User.tokenVersion + SecurityEvent model
- `apps/web/lib/auth.ts` — JWT callback reads tokenVersion, bumps invalidate session
- `apps/web/actions/settings.ts` — bump tokenVersion on password/email change, log SecurityEvent
- `apps/web/actions/reset-password.ts` — bump tokenVersion on reset, log SecurityEvent
- `apps/web/package.json` — Biome + Knip scripts

**Deleted/cleaned:**
- Unused imports u: `bend/pozivnice/page.tsx`, `dashboard/page.tsx`, `profil/[id]/page.tsx`, `app/page.tsx`, `skola/[slug]/page.tsx`, `musician-form.tsx`, `verification-form.tsx`, `search-tabs.tsx`
- `MAX_DISTANCE_KM` iz `lib/matching.ts`
- Unused `error` u `chat-window.tsx`

---

## Faza 1: Odblokirati build (9 `any` errors → 0)

### Task 1: Tipizovati `(global as any).__io`

**Files:**
- Create: `apps/web/types/socket.ts`
- Modify: `apps/web/lib/socket.ts`
- Modify: `apps/web/custom-server.ts:36`

- [ ] **Step 1: Kreiraj globalAugmentation fajl**

`apps/web/types/socket.ts`:
```typescript
import type { Server as SocketIOServer } from "socket.io";

declare global {
  // eslint-disable-next-line no-var
  var __io: SocketIOServer | undefined;
}

export {};
```

- [ ] **Step 2: Uključi u tsconfig**

Otvori `apps/web/tsconfig.json` i dodaj `"types/**/*.ts"` u `include` array ako već nije (proveri — `**/*.ts` pokriva, pa verovatno ne treba, ali verifikuj).

- [ ] **Step 3: Prepravi `lib/socket.ts`**

Zameni ceo fajl:
```typescript
import "@/types/socket";
import { Server as SocketIOServer } from "socket.io";

export function getIO(): SocketIOServer | null {
  return globalThis.__io ?? null;
}
```

- [ ] **Step 4: Prepravi `custom-server.ts:36`**

Zameni `(global as any).__io = io;` sa:
```typescript
globalThis.__io = io;
```
Dodaj import na vrh ako ga nema:
```typescript
import "./types/socket";
```

- [ ] **Step 5: Verifikuj type-check**

`cd apps/web && pnpm type-check`
Expected: nema grešaka.

- [ ] **Step 6: Commit**

```bash
git add apps/web/types/socket.ts apps/web/lib/socket.ts apps/web/custom-server.ts apps/web/tsconfig.json
git commit -m "refactor(types): globalThis.__io umesto (global as any) za Socket.io singleton"
```

---

### Task 2: Tipizovati `existing` u `band-form.tsx`

**Files:**
- Modify: `apps/web/components/band/band-form.tsx:32,67,72`

- [ ] **Step 1: Definiši ExistingBand tip**

Na vrhu `band-form.tsx`, ispod postojećih importova dodaj:
```typescript
type ExistingBand = {
  name?: string;
  bio?: string;
  city?: string;
  foundedYear?: number | null;
  genres?: { genreId: string }[];
  instrumentNeeds?: {
    instrumentId: string;
    description?: string | null;
    urgency?: "LOW" | "NORMAL" | "HIGH";
  }[];
  rehearsalFreq?: string | null;
  hasGigs?: boolean;
  repertoireDesc?: string | null;
  websiteUrl?: string | null;
  instagramHandle?: string | null;
  youtubeUrl?: string | null;
  phone?: string | null;
};
```

- [ ] **Step 2: Zameni `existing?: any` sa typed verzijom**

Red 32: `existing?: any;` → `existing?: ExistingBand;`

- [ ] **Step 3: Ukloni `any` u map callback-ovima**

Red 67: `.map((g: any) => g.genreId)` → `.map((g) => g.genreId)` (sad TS infer-uje)
Red 72: `.map((n: any) => ({` → `.map((n) => ({`

- [ ] **Step 4: Očisti unused `_` na redu 134**

Pronađi `const _` ili `.map((_, i) =>` pattern — ako je stvarno neupotrebljen, zameni sa `.map((item, i) =>` koristeći prefiks podvlaku u destrukturiranju samo ako ESLint to dozvoljava. Alternativno, rename u `__unused` je brutalan; preporučeno: strukturno izbaci neupotrebljeni parametar ili iskoristi. Proveri lokalno kontekst pa odluči.

- [ ] **Step 5: Verifikuj**

`cd apps/web && pnpm type-check && pnpm lint --file components/band/band-form.tsx`

- [ ] **Step 6: Commit**

```bash
git add apps/web/components/band/band-form.tsx
git commit -m "refactor(band-form): ExistingBand tip umesto any"
```

---

### Task 3: Tipizovati notifications u `notification-bell.tsx`

**Files:**
- Modify: `apps/web/components/layout/notification-bell.tsx:27,53`

- [ ] **Step 1: Proveri povratni tip `getNotifications` iz `actions/notifications.ts`**

`grep -n "export.*getNotifications" apps/web/actions/notifications.ts` — vidi return type. Ako funkcija vraća Prisma row, izvuci tip preko:
```typescript
import type { getNotifications } from "@/actions/notifications";
type NotificationItem = Awaited<ReturnType<typeof getNotifications>>[number];
```

- [ ] **Step 2: Ubaci `NotificationItem` tip na vrh fajla**

Ispod postojećih importa u `notification-bell.tsx`:
```typescript
type NotificationItem = Awaited<ReturnType<typeof getNotifications>>[number];
```

- [ ] **Step 3: Zameni `any[]` sa `NotificationItem[]`**

Red 27: `useState<any[]>([])` → `useState<NotificationItem[]>([])`
Red 53: `.filter((n: any) => !n.read).map((n: any) => n.id)` → `.filter((n) => !n.read).map((n) => n.id)`

- [ ] **Step 4: Ukloni unused `isPending`**

Red 29: `const [isPending, startTransition] = useTransition();` → `const [, startTransition] = useTransition();`

- [ ] **Step 5: Verifikuj**

`cd apps/web && pnpm type-check && pnpm lint --file components/layout/notification-bell.tsx`

- [ ] **Step 6: Commit**

```bash
git add apps/web/components/layout/notification-bell.tsx
git commit -m "refactor(notif-bell): NotificationItem tip + ukloni unused isPending"
```

---

### Task 4: Tipizovati `musicianProfile` include u `dashboard/page.tsx`

**Files:**
- Modify: `apps/web/app/(app)/dashboard/page.tsx:286,287`

- [ ] **Step 1: Identifikuj include tip**

Pregled — `mp.instruments` je Prisma `MusicianInstrument[]` sa `{ instrument: Instrument, isPrimary: boolean }`. Isto za `mp.genres`.

Na vrhu fajla dodaj Prisma helper tip — nađi include definiciju (verovatno `getMatchesForMusician` ili dashboard query) i iskoristi:
```typescript
import type { Prisma } from "@prisma/client";

type DashboardMusicianProfile = Prisma.MusicianProfileGetPayload<{
  include: {
    instruments: { include: { instrument: true } };
    genres: { include: { genre: true } };
  };
}>;
```
(Ili samo tipuj parametre direktno u map.)

- [ ] **Step 2: Zameni `any` u map-u**

Red 286: `.map((i: any) => ({` → `.map((i) => ({` (posle uvođenja gornjeg tipa, mp će biti typed pa TS infer-uje).
Red 287: `.map((g: any) => ({` → `.map((g) => ({`

Ako `mp` tip nije inferovan, enforce cast:
```typescript
const mp = profile.musicianProfile as DashboardMusicianProfile;
```

- [ ] **Step 3: Očisti unused import `getInstrumentEmoji` (red 30)**

Red 30: ukloni `getInstrumentEmoji` iz import-a ako se ne koristi u fajlu (grep za usage u fajlu prvo).

- [ ] **Step 4: Verifikuj**

`cd apps/web && pnpm type-check && pnpm lint --file app/\(app\)/dashboard/page.tsx`

- [ ] **Step 5: Commit**

```bash
git add apps/web/app/\(app\)/dashboard/page.tsx
git commit -m "refactor(dashboard): tipovi iz Prisma.GetPayload umesto any"
```

---

### Task 5: Tipizovati search rezultate (uklanjamo eslint-disable)

**Files:**
- Modify: `apps/web/components/search/search-tabs.tsx:10-13`
- Modify: `apps/web/components/search/results-grid.tsx:12-13`
- Modify: `apps/web/actions/search.ts:80-82`

- [ ] **Step 1: Izvuci tipove iz search action-a**

U `actions/search.ts` — ako već ne postoji, na kraju fajla export-uj:
```typescript
export type MusicianSearchResult = Awaited<ReturnType<typeof searchMusicians>>;
export type BandSearchResult = Awaited<ReturnType<typeof searchBands>>;
```

- [ ] **Step 2: Zameni `any` na orderBy (red 82)**

Uvedi Prisma input tip:
```typescript
let orderBy: Prisma.MusicianProfileOrderByWithRelationInput;
```
(Import `Prisma` iz `@prisma/client` na vrhu.)
Ukloni eslint-disable komentar iznad.

- [ ] **Step 3: Prepravi `search-tabs.tsx`**

```typescript
import type { MusicianSearchResult, BandSearchResult } from "@/actions/search";

interface SearchTabsProps {
  tab: string;
  musicianResults: MusicianSearchResult | null;
  bandResults: BandSearchResult | null;
  matchScores?: Record<string, number>;
}
```
Ukloni oba eslint-disable komentara. Ukloni unused `BandCard` import.

- [ ] **Step 4: Prepravi `results-grid.tsx`**

Ekstraktuj item tip iz MusicianSearchResult — ako je shape `{ results: T[]; total; page; totalPages }`:
```typescript
import type { MusicianSearchResult, BandSearchResult } from "@/actions/search";

type ResultsData = MusicianSearchResult | BandSearchResult;

interface ResultsGridProps {
  type: "musician" | "band";
  data: ResultsData;
  matchScores?: Record<string, number>;
}
```
Koristi type guard `type === "musician" ? ... : ...` i let TS narrow. Ukloni eslint-disable.

- [ ] **Step 5: Verifikuj**

`cd apps/web && pnpm type-check`

- [ ] **Step 6: Commit**

```bash
git add apps/web/actions/search.ts apps/web/components/search/
git commit -m "refactor(search): ukloni eslint-disable + tipuj iz server action ReturnType"
```

---

### Task 6: Očisti preostale lint warnings (unused imports/vars)

**Files:**
- Modify: `apps/web/app/(app)/bend/pozivnice/page.tsx:5` — ukloni `MapPin`
- Modify: `apps/web/app/(app)/profil/[id]/page.tsx:7,9` — ukloni `Badge`, `Card`, `CardContent`, `CardHeader`
- Modify: `apps/web/app/page.tsx:3` — ukloni `Handshake`
- Modify: `apps/web/app/skola/[slug]/page.tsx:8` — ukloni `KeyRound`
- Modify: `apps/web/components/profile/musician-form.tsx:205,236,248` — `_` unused
- Modify: `apps/web/components/profile/verification-form.tsx:22` — unused `schoolSlug`
- Modify: `apps/web/components/messaging/chat-window.tsx:71` — unused `error`
- Modify: `apps/web/lib/matching.ts:38` — ukloni `MAX_DISTANCE_KM`

- [ ] **Step 1: Redom obrni kroz fajlove, ukloni samo ono što build report kaže**

Za svaki `_ assigned a value but never used` — proveri kontekst. Ako je stvarno nepotreban, izbriši liniju. Ako je placeholder za budući kod, rename u `_unused`.

Za `error` unused u try/catch — ili iskoristi (`console.error(error)` → ne, striktno čistimo) ili ukloni binding (`catch { ... }`).

- [ ] **Step 2: Proveri da `MAX_DISTANCE_KM` u matching.ts nije vezan za filter**

`grep -n "MAX_DISTANCE_KM" apps/web` — ako je stvarno mrtav, briši ga. Ako se eventualno namerno kao fallback — ostavi i `// @ts-expect-error` ili stavi u eksport-komentare. Verovatno jednostavno briši.

- [ ] **Step 3: Verifikuj**

`cd apps/web && pnpm lint`
Expected: 0 warnings, 0 errors.

- [ ] **Step 4: Verifikuj build prolazi**

`cd apps/web && pnpm build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -u
git commit -m "chore(lint): ukloni unused import-e i vars u 8 fajlova"
```

---

## Faza 2: Shared utilities

### Task 7: Ekstraktuj haversine u `lib/utils/geo.ts`

**Files:**
- Create: `apps/web/lib/utils/geo.ts`
- Modify: `apps/web/lib/matching.ts:43-60` (remove local)
- Modify: `apps/web/actions/search.ts:12-30` (remove local)

- [ ] **Step 1: Kreiraj shared util**

`apps/web/lib/utils/geo.ts`:
```typescript
/**
 * Great-circle distance (km) between two lat/lon points.
 * Uses the haversine formula. Returns kilometers.
 */
export function haversine(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth radius km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
```

- [ ] **Step 2: Zameni u `lib/matching.ts`**

Ukloni lokalnu `haversine` funkciju (linije 43–60 ili gde je definisana). Na vrhu dodaj:
```typescript
import { haversine } from "@/lib/utils/geo";
```

- [ ] **Step 3: Zameni u `actions/search.ts`**

Isto — ukloni lokalnu, dodaj import.

- [ ] **Step 4: Verifikuj da su rezultati identični**

`cd apps/web && pnpm type-check && pnpm build`

- [ ] **Step 5: Commit**

```bash
git add apps/web/lib/utils/geo.ts apps/web/lib/matching.ts apps/web/actions/search.ts
git commit -m "refactor(geo): shared haversine u lib/utils/geo.ts (dedup 2 kopije)"
```

---

### Task 8: Dedupe MEDIA_LIMITS

**Files:**
- Modify: `apps/web/components/profile/media-showcase-editor.tsx:51-52`
- Modify: `apps/web/app/api/upload/route.ts` (ako ima duplikat)

- [ ] **Step 1: Potvrdi izvor istine**

`lib/validators.ts:127-129` — `MEDIA_LIMITS.MAX_VIDEOS_PER_USER = 3`, `MAX_IMAGES_PER_USER = 4`. Ovo je izvor.

- [ ] **Step 2: Prepravi `media-showcase-editor.tsx`**

Ukloni redove 51–52. Na vrhu dodaj:
```typescript
import { MEDIA_LIMITS } from "@/lib/validators";
```

U Section pozivima, zameni:
- `${MAX_VIDEOS}` → `${MEDIA_LIMITS.MAX_VIDEOS_PER_USER}`
- `${MAX_IMAGES}` → `${MEDIA_LIMITS.MAX_IMAGES_PER_USER}`
- `maxItems={MAX_VIDEOS}` → `maxItems={MEDIA_LIMITS.MAX_VIDEOS_PER_USER}`
- `maxItems={MAX_IMAGES}` → `maxItems={MEDIA_LIMITS.MAX_IMAGES_PER_USER}`

- [ ] **Step 3: Proveri `app/api/upload/route.ts`**

`grep -n "MEDIA_LIMITS\|MAX_VIDEOS\|MAX_IMAGES\|\b3\b\|\b4\b" apps/web/app/api/upload/route.ts` — ako postoje hardkodovani brojevi koji označavaju limite, zameni sa import-om iz `MEDIA_LIMITS`.

- [ ] **Step 4: Verifikuj**

`cd apps/web && pnpm type-check && pnpm build`

- [ ] **Step 5: Commit**

```bash
git add apps/web/components/profile/media-showcase-editor.tsx apps/web/app/api/upload/route.ts
git commit -m "refactor(media): MEDIA_LIMITS jedini izvor istine (validators.ts)"
```

---

### Task 9: Console log cleanup (targeted)

**Files:**
- Modify: `apps/web/components/profile/musician-form.tsx:316` — `console.error("Save error:", error)` → toast ili ukloni
- Modify: `apps/web/components/band/band-form.tsx:209` — isto
- Modify: `apps/web/components/profile/media-upload-button.tsx:47` — isto
- Modify: `apps/web/actions/profile.ts:14` — debug log, ukloni ili provertraj env
- Modify: `apps/web/actions/profile.ts:58` — isto

**Keep (legitno server logging):**
- `custom-server.ts:65,94,99` — server lifecycle logs
- `lib/media/worker.ts` — worker logs
- `lib/media/transcode.ts:114` — ffmpeg cleanup
- `actions/*.ts console.error` u email send failure branch-evima — legitimno (fallback logging kada email ne ode)

- [ ] **Step 1: Klijentski console.error → toast (već imamo sonner)**

U `musician-form.tsx:316`:
```typescript
// Before
console.error("Save error:", error);
// After
toast.error("Greška pri čuvanju profila. Pokušaj ponovo.");
```
(Import `toast` iz `sonner` ako nije već.)

Isto u `band-form.tsx:209` i `media-upload-button.tsx:47`.

- [ ] **Step 2: Strip debug logs iz `actions/profile.ts`**

Red 14: `console.error("Validation errors:", JSON.stringify(...))` — ovo je debug, ukloni. Zod error već se propagira preko return value.

Red 58: `console.error("Prisma upsert error:", error)` — ostaviti ili zameniti sa proper error return-om. Predlog: ostaviti, jer je to server-side unhandled error koji želimo da vidimo u production log-u (dok ne dodamo Sentry u Stage 6).

- [ ] **Step 3: Verifikuj**

`cd apps/web && pnpm type-check && pnpm build`

- [ ] **Step 4: Commit**

```bash
git add -u
git commit -m "chore(logs): zameni klijentski console.error toastom + ukloni debug logove"
```

---

## Faza 3: Tooling (Biome + Knip)

### Task 10: Biome setup

**Files:**
- Create: `apps/web/biome.json`
- Modify: `apps/web/package.json`

- [ ] **Step 1: Instaliraj Biome**

```bash
cd apps/web && pnpm add -D @biomejs/biome
```

- [ ] **Step 2: Init config**

```bash
cd apps/web && pnpm biome init
```

Ovo kreira `biome.json`. Edituj ga da matchuje projekat:
```json
{
  "$schema": "https://biomejs.dev/schemas/1.9.0/schema.json",
  "organizeImports": { "enabled": true },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "suspicious": {
        "noExplicitAny": "error",
        "noConsole": "warn"
      },
      "style": {
        "useImportType": "error"
      }
    }
  },
  "files": {
    "ignore": [
      "node_modules",
      ".next",
      "public",
      "prisma/migrations",
      "emails/.react-email"
    ]
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "double",
      "semicolons": "always",
      "trailingCommas": "all"
    }
  }
}
```

- [ ] **Step 3: Dodaj skripte u `package.json`**

```json
{
  "scripts": {
    "format": "biome format --write .",
    "check": "biome check --write ."
  }
}
```

- [ ] **Step 4: Pokreni na projektu**

```bash
cd apps/web && pnpm check
```

**Napomena:** Biome će verovatno predložiti *dosta* auto-fix-ova. To je OK — cilj je jedinstven stil. Ali proveri diff pre commit-a.

- [ ] **Step 5: Verifikuj da build i dalje prolazi**

```bash
cd apps/web && pnpm type-check && pnpm build
```

- [ ] **Step 6: Commit (u 2 koraka — config + auto-fix diff separately za lakši review)**

```bash
git add apps/web/biome.json apps/web/package.json
git commit -m "chore(tooling): Biome setup za linting + formatting"

git add -u
git commit -m "style(biome): auto-fix preko celog projekta"
```

---

### Task 11: Knip setup

**Files:**
- Create: `apps/web/knip.config.ts`
- Modify: `apps/web/package.json`

- [ ] **Step 1: Instaliraj Knip**

```bash
cd apps/web && pnpm add -D knip
```

- [ ] **Step 2: Kreiraj minimalnu konfiguraciju**

`apps/web/knip.config.ts`:
```typescript
import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: [
    "custom-server.ts",
    "next.config.ts",
    "app/**/{page,layout,loading,error,not-found,route}.{ts,tsx}",
    "app/api/**/route.ts",
    "prisma/seed.ts",
  ],
  project: ["**/*.{ts,tsx}!"],
  ignore: [
    "next-env.d.ts",
    ".next/**",
    "emails/.react-email/**",
  ],
  ignoreDependencies: [
    "tailwindcss", // PostCSS plugin
  ],
};

export default config;
```

- [ ] **Step 3: Dodaj skriptu**

```json
{
  "scripts": {
    "knip": "knip"
  }
}
```

- [ ] **Step 4: Pokreni**

```bash
cd apps/web && pnpm knip
```

Output će imati listu:
- Unused files
- Unused exports
- Unused dependencies
- Unused devDependencies

**CRITICAL:** Ne briši nešto samo zato što Knip tvrdi da je unused. Pregledaj svaki entry:
- Server actions koje se pozivaju iz forme mogu ispasti "unused" ako Knip ne prati `useFormAction`. Ako jeste fjutured u kodu — false positive, dodaj u `ignore`.
- Types koji se koriste samo kao generika mogu ispasti "unused". False positive.

Za svaki stvarno mrtav export/file, briši u manjim commit-ima.

- [ ] **Step 5: Verifikuj**

```bash
cd apps/web && pnpm type-check && pnpm build
```

- [ ] **Step 6: Commit**

```bash
git add apps/web/knip.config.ts apps/web/package.json
git commit -m "chore(tooling): Knip setup za detekciju mrtvog koda"

# za svaki file/export koji si obrisao:
git add -u
git commit -m "chore(knip): ukloni mrtav kod <kratko>"
```

---

## Faza 4: Security hardening (follow-up iz Stage 1–3)

### Task 12: User.tokenVersion + JWT session invalidation

**Files:**
- Modify: `apps/web/prisma/schema.prisma`
- New migration
- Modify: `apps/web/lib/auth.ts`
- Modify: `apps/web/actions/settings.ts` (password change, email change)
- Modify: `apps/web/actions/reset-password.ts`

- [ ] **Step 1: Dodaj `tokenVersion` u schema.prisma**

U `model User`:
```prisma
tokenVersion Int @default(0)
```

- [ ] **Step 2: Generiši migraciju**

```bash
cd apps/web && pnpm prisma migrate dev --name user_token_version
```

Proveri SQL u novoj migraciji — treba da bude `ALTER TABLE "user" ADD COLUMN "token_version" INTEGER NOT NULL DEFAULT 0`.

- [ ] **Step 3: Update JWT callback u `lib/auth.ts`**

Pronađi `callbacks.jwt` — već čita user u authorize. Sad:
```typescript
async jwt({ token, user, trigger }) {
  if (user) {
    token.id = user.id;
    token.tokenVersion = (user as { tokenVersion?: number }).tokenVersion ?? 0;
  }
  // Proveri da li je tokenVersion u DB promenjen (samo na update trigger ili refresh)
  if (trigger === "update" && token.id) {
    const fresh = await db.user.findUnique({
      where: { id: token.id as string },
      select: { tokenVersion: true },
    });
    if (fresh && fresh.tokenVersion !== token.tokenVersion) {
      return null; // invalidate — vraća se na sign-in
    }
  }
  return token;
},
```

**Važno:** Napomena iz prethodnog review-a — JWT callback se optimizovano nije zvao po request-u. Zato implementacija **ne proverava DB na svaki zahtev** (to bi bilo performance regression). Umesto toga, tokenVersion se čuva u JWT-u pri sign-in-u i poredi pri trigger `"update"` ili pri `session` callback-u koji iza kulisa pogađa DB samo retko.

Alternativa (jednostavnija): pošto next-auth JWT session traje po default-u 30 dana i refresh-uje se po access-u, može se bumpiti tokenVersion kroz `await auth.update({})` koji forsira re-fetch. U tom slučaju:
- Nakon password change/reset, pozivamo `await signOut()` na toj sesiji i user-u poruka "morate se ponovo prijaviti".

**Odluka za ovaj plan:** idemo sa jednostavnijom varijantom — **forsirati sign-out** posle sensitive action-a. Ne diraj JWT callback.

Ažuriraj steps: skip komplikovanu JWT proveru, umesto toga u action-u koji menja lozinku/email — pozovi `signOut({ redirectTo: "/prijava" })` posle uspešnog commit-a.

- [ ] **Step 3b: (korigovano) Forsiraj sign-out u `actions/settings.ts` changePassword**

Uvezi `signOut` iz `@/lib/auth`. Na kraju uspešnog password change-a:
```typescript
await signOut({ redirect: false }); // server action — bez redirect-a
return { success: true, signedOut: true };
```

Na klijentu (password-section.tsx) — kad action vrati `signedOut: true`, redirect na `/prijava?razlog=password-changed`.

- [ ] **Step 3c: Isto u `resetPassword` u `actions/reset-password.ts`**

Posle password set-a + verify email-a, pozovi `signOut({ redirect: false })`. User tek onda klikne "prijava" na confirmation page-u.

(Reset flow je već non-authenticated, pa nema šta da se sign-out-uje. Ovo se odnosi samo ako je user već ulogovan pa menja lozinku preko settings-a.)

- [ ] **Step 3d: Email change na NOVI email (kad potvrdi token)** — isto sign-out.

- [ ] **Step 4: Verifikuj**

`cd apps/web && pnpm type-check && pnpm build`

Manual test (posle migracije):
1. Logiraj se.
2. `/podesavanja` → promeni lozinku.
3. Očekivano: izbačen na `/prijava` sa porukom.

- [ ] **Step 5: Commit**

```bash
git add apps/web/prisma/
git commit -m "feat(security): tokenVersion polje na User + migracija"

git add apps/web/actions/settings.ts apps/web/actions/reset-password.ts apps/web/lib/auth.ts apps/web/app/\(auth\)/podesavanja/
git commit -m "feat(security): sign-out posle password/email change za session invalidation"
```

**Napomena za Stage 6 (launch prep):** Puna tokenVersion-based invalidacija (koja vredi i za remember-me cookie-je preko više uređaja) ide u Stage 6 zajedno sa Sentry-jem i produkcijskom harness-om.

---

### Task 13: Email case normalization migracija

**Files:**
- New migration (raw SQL)

- [ ] **Step 1: Kreiraj migraciju**

```bash
cd apps/web && pnpm prisma migrate dev --name email_lowercase --create-only
```

Otvori generisanu migraciju i zameni sadržaj:
```sql
-- Migrate all existing user emails to lowercase
UPDATE "user" SET email = LOWER(email) WHERE email != LOWER(email);

-- Grandfather credentials users (pre email verify bio je opcion)
UPDATE "user" SET email_verified = NOW()
  WHERE email_verified IS NULL
    AND password_hash IS NOT NULL;
```

**Proveri tačne nazive kolona** (`email_verified` vs `emailVerified`, `password_hash` vs `passwordHash`) — Prisma mapira camelCase u snake_case samo kad ima `@map`. Verifikuj:

```bash
cd apps/web && pnpm prisma format && grep -A3 "model User" apps/web/prisma/schema.prisma | head -20
```

- [ ] **Step 2: Primeni migraciju**

```bash
cd apps/web && pnpm prisma migrate dev
```

- [ ] **Step 3: Verifikuj**

Poveži se na Neon (DATABASE_URL) i:
```sql
SELECT email FROM "user" WHERE email != LOWER(email); -- mora biti prazan
SELECT COUNT(*) FROM "user" WHERE email_verified IS NULL AND password_hash IS NOT NULL; -- mora biti 0
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/prisma/migrations/
git commit -m "chore(db): migracija — email lowercase + grandfather credentials users"
```

---

### Task 14: SecurityEvent audit log

**Files:**
- Modify: `apps/web/prisma/schema.prisma`
- New migration
- Create: `apps/web/lib/security-events.ts`
- Modify: `apps/web/actions/settings.ts`
- Modify: `apps/web/actions/reset-password.ts`

- [ ] **Step 1: Dodaj SecurityEvent model u schema.prisma**

```prisma
model SecurityEvent {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      SecurityEventType
  ipAddress String?
  userAgent String?
  metadata  Json?
  createdAt DateTime @default(now())

  @@index([userId, createdAt])
  @@map("security_event")
}

enum SecurityEventType {
  PASSWORD_CHANGED
  PASSWORD_RESET
  EMAIL_CHANGE_REQUESTED
  EMAIL_CHANGED
  ACCOUNT_DELETED
  LOGIN_SUCCESS
  LOGIN_FAILED
}
```

Dodaj relaciju u User:
```prisma
securityEvents SecurityEvent[]
```

- [ ] **Step 2: Generiši migraciju**

```bash
cd apps/web && pnpm prisma migrate dev --name security_event
```

- [ ] **Step 3: Helper za logging**

`apps/web/lib/security-events.ts`:
```typescript
import { db } from "@/lib/db";
import type { SecurityEventType } from "@prisma/client";
import { headers } from "next/headers";

type LogInput = {
  userId: string;
  type: SecurityEventType;
  metadata?: Record<string, unknown>;
};

export async function logSecurityEvent({ userId, type, metadata }: LogInput): Promise<void> {
  try {
    const h = await headers();
    const ipAddress =
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
    const userAgent = h.get("user-agent");

    await db.securityEvent.create({
      data: {
        userId,
        type,
        ipAddress: ipAddress ?? undefined,
        userAgent: userAgent ?? undefined,
        metadata: metadata ? (metadata as object) : undefined,
      },
    });
  } catch (err) {
    // Log failure ne sme da ruši action
    console.error("[security-event] log failed", err);
  }
}
```

- [ ] **Step 4: Ubaci u action-e**

U `actions/settings.ts`:
- Posle password change success: `await logSecurityEvent({ userId, type: "PASSWORD_CHANGED" })`
- Posle email change request: `type: "EMAIL_CHANGE_REQUESTED", metadata: { newEmail }`
- Posle email change confirm: `type: "EMAIL_CHANGED", metadata: { oldEmail, newEmail }`
- Posle account delete: `type: "ACCOUNT_DELETED"` — **pre** brisanja (inače cascade briše event). Zapravo: logi u SecurityEvent **bez FK** na user, ili pre delete-a sa FK i onda onDelete: Cascade briše i event. **Odluka:** zadrži FK, logi pre delete-a. Event će biti obrisan zajedno sa user-om, što je OK za GDPR/ZZPL usklađenost.

U `actions/reset-password.ts`:
- Posle reset password success: `type: "PASSWORD_RESET"`

U `lib/auth.ts` authorize:
- Uspešan login: `type: "LOGIN_SUCCESS"` (opcion — može biti noisy; ostavi za Stage 6 ako želimo full audit)
- Failed login: same caveat

**Za ovaj plan:** fokusiraj samo na sensitive actions (password/email/delete), ne login. Manja kolona, manje buke.

- [ ] **Step 5: Verifikuj**

`cd apps/web && pnpm type-check && pnpm build`

Manual: promeni lozinku, proveri u DB:
```sql
SELECT * FROM security_event ORDER BY created_at DESC LIMIT 5;
```

- [ ] **Step 6: Commit**

```bash
git add apps/web/prisma/
git commit -m "feat(security): SecurityEvent model + migracija"

git add apps/web/lib/security-events.ts apps/web/actions/settings.ts apps/web/actions/reset-password.ts
git commit -m "feat(security): audit log za password/email/delete operacije"
```

---

## Faza 5: Sitne cleanup-e iz review-a

### Task 15: Reorder deletePhysicalFiles (posle DB commit-a)

**Files:**
- Modify: `apps/web/actions/media.ts`

- [ ] **Step 1: Prepravi `deleteMedia`**

Trenutno:
```typescript
await deletePhysicalFiles(media.url, media.thumbnailUrl);
await db.media.delete({ where: { id: mediaId } });
```

Zameni sa:
```typescript
await db.media.delete({ where: { id: mediaId } });
// DB commit prošao — sada briši fajlove (best-effort, ne ruši nam ako file ne postoji)
await deletePhysicalFiles(media.url, media.thumbnailUrl);
```

**Why:** Ako DB delete faila (FK constraint, network), fajl je već obrisan, a DB red ostaje — user vidi "broken" media.

- [ ] **Step 2: Verifikuj**

`cd apps/web && pnpm type-check && pnpm build`

- [ ] **Step 3: Commit**

```bash
git add apps/web/actions/media.ts
git commit -m "fix(media): briši fajlove posle DB delete-a (ne pre) — race safety"
```

---

### Task 16: useEffect sync za `order` state u MediaShowcaseEditor

**Files:**
- Modify: `apps/web/components/profile/media-showcase-editor.tsx:90`

- [ ] **Step 1: Dodaj useEffect sync**

U `Section` komponenti, posle `const [order, setOrder] = useState(items.map((i) => i.id));`:
```typescript
useEffect(() => {
  setOrder(items.map((i) => i.id));
}, [items]);
```

Dodaj `useEffect` u import.

**Why:** Kada parent re-renderuje (router.refresh posle delete/upload), `items` prop se menja, ali lokalni `order` state ostaje stale — pokazuje obrisanu stavku dok user ne reload-uje stranicu.

- [ ] **Step 2: Verifikuj**

`cd apps/web && pnpm type-check && pnpm build`

Manual test:
1. Uploaduj sliku.
2. Obriši je.
3. Očekivano: nestaje odmah, bez reload-a.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/profile/media-showcase-editor.tsx
git commit -m "fix(media-editor): sync order state kada se items prop promeni"
```

---

### Task 17: Final verification

- [ ] **Step 1: Tip-ček**

```bash
cd apps/web && pnpm type-check
```
Expected: 0 errors.

- [ ] **Step 2: Build**

```bash
cd apps/web && pnpm build
```
Expected: PASS (production build success).

- [ ] **Step 3: Biome check**

```bash
cd apps/web && pnpm check
```
Expected: 0 errors (warnings po toleranciji).

- [ ] **Step 4: Knip provera**

```bash
cd apps/web && pnpm knip
```
Expected: drastično manje false positive-a nego prvi run.

- [ ] **Step 5: Smoke test (manual)**

```bash
cd apps/web && pnpm dev
```

Test:
1. Login
2. Promeni lozinku → sign-out redirect
3. Uploaduj sliku → briši → nestaje bez reload-a
4. Settings → notifications toggle radi
5. Search radi
6. Dashboard se renderuje

- [ ] **Step 6: Push na origin**

```bash
git push origin main
```

- [ ] **Step 7: Update memory**

U `~/.claude/projects/-Users-private/memory/project_bandmatch.md` i `project_bandmatch_roadmap.md`, označi Stage 4 kao završen. Sledeći — Stage 5 (heavy refactor) ili Stage 6 (launch prep).

---

## Rezime

**9 commit grupa, očekivano trajanje 1–2 dana.**

Faza | Scope | Commits
---|---|---
1 | 9 `any` errors + unused vars | ~6
2 | Shared geo + MEDIA_LIMITS + console cleanup | 3
3 | Biome + Knip | 3
4 | tokenVersion + email migracija + audit log | 4
5 | Media fixes | 2

**Preduslov za Stage 5 (heavy refactor):** ✅ `pnpm build` zeleno.
**Preduslov za Stage 6 (launch prep):** ✅ tokenVersion + audit log + email migracija.

---

*Created: 2026-04-13*
*Spec: `docs/superpowers/specs/2026-04-12-code-quality-refactor.md` (Faze 1-2 + review follow-ups)*
