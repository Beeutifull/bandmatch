# BandMatch — Code Quality Refactor Plan

## Problem

Kod odaje da je AI-generisan: nema testova, nema shared tipova, ogromne komponente, duplirani paterni, nema error/loading state-ova.

## Trenutno stanje

| Metrika | Vrijednost | Senior standard |
|---|---|---|
| Testovi | 0 | 50+ (unit + integration) |
| Error boundaries | 0 | 1 per route group |
| Loading states | 0 | 1 per route |
| Custom hooks | 0 | 5-10 |
| Types fajlovi | 0 | 3-5 shared |
| `any` tipovi | 11 | 0 |
| Console.log/error | 4 | 0 u produkciji |
| Duplirani haversine | 2 fajla | 1 (shared util) |
| Gradient avatar pattern | 16 copy-paste | 1 (shared komponenta) |
| Hardkodirani stringovi | 15+ error poruka | Constants file |
| Fajlovi 500+ linija | 3 | 0 (max 200-300) |
| Fajlovi 300+ linija | 5 | Max 1-2 |

## Alati za kvalitet

### Biome (zamjena za ESLint + Prettier)
- 472 pravila, 35x brži od Prettier
- Jedan alat za linting + formatiranje
- `npx @biomejs/biome init` → `biome.json`
- `biome check --write .` za auto-fix

### Knip (mrtav kod)
- Nalazi nekorišćene exporte, importove, fajlove, zavisnosti
- `npx knip` za analizu

### TypeScript strict
- `strict: true` u tsconfig (vjerovatno već imamo)
- `noUncheckedIndexedAccess: true` za sigurnije array pristupe

### code-simplifier plugin
- Već instaliran u Claude Code
- Refaktoriše kod za čitljivost i maintainability

---

## Refactor Plan — Po fazama

### Faza 1: Infrastruktura kvaliteta

#### 1.1 Instalirati Biome
```bash
pnpm add -D @biomejs/biome
npx @biomejs/biome init
```
Konfiguracija: formatiranje + linting pravilima.
Pokrenuti na cijelom projektu: `biome check --write .`

#### 1.2 Pokrenuti Knip
```bash
npx knip
```
Obrisati mrtav kod, nekorišćene exporte, nepotrebne dependency-je.

#### 1.3 Fiksirati TypeScript strict
- Provjeriti tsconfig.json za strict mode
- Ukloniti sve `any` tipove (11 komada)
- Ukloniti sve `console.log/error` (4 komada) — koristiti proper error handling

---

### Faza 2: Shared tipovi i utilities

#### 2.1 Kreirati `types/` folder
```
types/
  index.ts          — barrel export
  user.ts           — User, MusicianProfile tipovi
  band.ts           — Band, BandMember, BandInvite tipovi
  music.ts          — Genre, Instrument, MediaFile tipovi
  search.ts         — SearchParams, SearchResult tipovi
  notification.ts   — Notification tipovi
```

#### 2.2 Kreirati `utils/` folder
```
utils/
  geo.ts            — haversine (JEDNA kopija, importovati svugde)
  format.ts         — formatTime, formatDate, getRelativeTime
  avatar.ts         — getAvatarGradient, getInitials (centralizovati 16 copy-paste)
  constants.ts      — EXP_LEVELS, LOOKING_FOR_OPTIONS, DAY_NAMES, error poruke
```

#### 2.3 Kreirati `hooks/` folder
```
hooks/
  use-auth.ts       — wrapper oko useSession sa typed returnima
  use-debounce.ts   — za search input debouncing
  use-socket.ts     — Socket.io hook sa auto-connect/disconnect
```

---

### Faza 3: Razbiti velike komponente

#### 3.1 `musician-form.tsx` (757 → ~200 linija)
Razbiti na:
```
components/profile/edit/
  musician-form.tsx        — glavni wrapper (~100 linija)
  sections/
    avatar-section.tsx     — upload profilne slike
    basic-info-section.tsx — bio, nivo, grad
    instruments-section.tsx — dodavanje instrumenata
    genres-section.tsx     — genre badge picker
    preferences-section.tsx — tražim, dostupni dani
    media-section.tsx      — audio/video upload
    links-section.tsx      — socijalni linkovi
  use-profile-form.ts     — custom hook sa svim state-om i handlerima
```

#### 3.2 `band-form.tsx` (589 → ~150 linija)
Ista struktura — reuse genre-section, media-section, links-section iz musician forme.

#### 3.3 `dashboard/page.tsx` (401 → ~100 linija)
Razbiti na:
```
app/(app)/dashboard/
  page.tsx                 — main layout, data fetching (~80 linija)
  components/
    welcome-header.tsx     — dobrodošao + stats
    stats-cards.tsx        — 4 stat kartice
    recommendations.tsx    — match preporuke grid
    my-bands-section.tsx   — moji bendovi
    new-in-city.tsx        — novo u tvom gradu
    completeness-hint.tsx  — hint za dopunu profila
```

---

### Faza 4: Shared komponente

#### 4.1 `components/shared/avatar.tsx`
Centralizovati gradient avatar logiku (16 copy-paste → 1 komponenta):
```tsx
interface AvatarProps {
  name: string;
  image?: string | null;
  size?: "sm" | "md" | "lg";
  shape?: "circle" | "rounded";
}
```

#### 4.2 `components/shared/empty-state.tsx`
Reusable empty state sa ikonom, tekstom, i CTA:
```tsx
interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; href: string };
}
```

#### 4.3 `components/shared/page-header.tsx`
Konzistentan header za stranice:
```tsx
interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  backLink?: { href: string; label: string };
}
```

#### 4.4 `components/shared/genre-picker.tsx`
Extract genre badge picker koji se koristi u musician-form, band-form, i filter-bar.

#### 4.5 `components/shared/instrument-picker.tsx`
Extract instrument select + skill level + add koji se koristi u musician-form i band-form.

---

### Faza 5: Error handling i loading states

#### 5.1 Error boundaries
```
app/(app)/error.tsx        — catch-all za app rute
app/(app)/profil/error.tsx — specifičan za profil
app/(auth)/error.tsx       — specifičan za auth
app/global-error.tsx       — globalni fallback
```

#### 5.2 Loading states
```
app/(app)/loading.tsx           — skeleton za app stranice
app/(app)/dashboard/loading.tsx — dashboard skeleton
app/(app)/pretraga/loading.tsx  — search skeleton
app/(app)/poruke/loading.tsx    — messages skeleton
```

#### 5.3 Server action error handling
Umjesto `throw new Error("Unauthorized")` na 20 mjesta:
```typescript
// lib/auth-guard.ts
export async function requireAuth() {
  const session = await auth();
  if (!session?.user) throw new AuthError("Unauthorized");
  return session;
}
```

---

### Faza 6: Testovi

#### 6.1 Unit testovi (Vitest)
```
__tests__/
  utils/
    geo.test.ts          — haversine formula
    format.test.ts       — date/time formatting
    avatar.test.ts       — gradient selection
  lib/
    matching.test.ts     — scoring algorithm
    rate-limit.test.ts   — rate limiting logic
    validators.test.ts   — Zod schema validation
```

#### 6.2 Integration testovi
```
__tests__/
  actions/
    auth.test.ts         — register flow
    messages.test.ts     — send/receive messages
    band.test.ts         — create/join/leave band
    search.test.ts       — search with filters
```

#### 6.3 Component testovi (React Testing Library)
```
__tests__/
  components/
    musician-card.test.tsx
    audio-player.test.tsx
    notification-bell.test.tsx
```

---

## Čeklista za "Senior Developer" kod

- [ ] Biome instaliran i konfigurisan
- [ ] Knip pokrenut, mrtav kod uklonjen
- [ ] 0 `any` tipova
- [ ] 0 `console.log/error` u produkcijskom kodu
- [ ] Shared types/ folder sa barrel exportima
- [ ] Shared utils/ (haversine, format, avatar, constants)
- [ ] Shared hooks/ (useAuth, useDebounce, useSocket)
- [ ] Nijedan fajl preko 300 linija
- [ ] Shared komponente (Avatar, EmptyState, PageHeader, GenrePicker)
- [ ] Error boundaries na svim route grupama
- [ ] Loading states (skeletoni) na ključnim stranicama
- [ ] Auth guard utility umjesto copy-paste
- [ ] 30+ unit testova
- [ ] 10+ integration testova
- [ ] CI pipeline sa lint + typecheck + test

---

*Created: 2026-04-12*
*Status: Plan spreman, čeka implementaciju*
