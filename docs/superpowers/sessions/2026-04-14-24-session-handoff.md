# Session Handoff — 14. aprila – 24. aprila 2026

**Prethodni handoff:** [`2026-04-12-13-session-handoff.md`](./2026-04-12-13-session-handoff.md) (Stage 1–3)

**Status:** Onboarding wizard, navigation redesign, matching feature, dashboard redesign — svi ZAVRŠENI. Demo events seed + ćirilica/UX polish usput.

**Ukupno commit-ova:** 105 na `main` (85 do 22.04 + 20 u poslednja 2 dana).

**Repo HEAD trenutno:** `d0575ff` (style(dashboard): naslovi sekcija u foreground boji)

**Ahead of `origin/main` by:** 105 (nije push-ovano — nije tražen push).

---

## 🧭 Mapa glavnih feature-a

### 1. Onboarding Wizard (14-16. april)

**Plan:** [`2026-04-14-onboarding-wizard.md`](../plans/2026-04-14-onboarding-wizard.md)
**Spec:** [`2026-04-14-onboarding-wizard-design.md`](../specs/2026-04-14-onboarding-wizard-design.md)

4 koraka, non-skippable, sa partial-save-om nakon svakog koraka:
1. **O tebi** — grad, bio, opciono godina rođenja
2. **Muzika** — nivo iskustva, instrumenti (sa primary), žanrovi
3. **Saradnja** — tražim (lookingFor), dostupni dani, oprema (strukturisano preko `EquipmentEditor`)
4. **Mediji i linkovi** — sve opciono

**Ključne stvari:**
- `MusicianProfile.onboardingCompletedAt` — flag (nullable) koji zatvara wizard
- Middleware enforcement: dok je null, sve app rute redirektuju na `/onboarding` (osim onboarding same rute)
- Per-step Zod šeme + `getInitialStep()` helper u `lib/onboarding.ts`
- Server actions: `saveOnboardingStep(step, data)` i `completeOnboarding()`
- `ProgressHeader` komponenta sa step indicator-om + progress bar
- Wizard shell drži state-ove sva 4 koraka + validation errors + transitions

### 2. Sidebar + Bottom Nav redesign (16. april)

**Plan:** [`2026-04-16-sidebar-bottom-nav.md`](../plans/2026-04-16-sidebar-bottom-nav.md)
**Spec:** [`2026-04-16-sidebar-bottom-nav-design.md`](../specs/2026-04-16-sidebar-bottom-nav-design.md)

Desktop = collapsible sidebar (w-16 / w-60, persistovan u localStorage), Mobile = fixed bottom tab bar + "Više" sheet.

**Nav stavke** (u `lib/nav-items.ts`): Dashboard / Pretraga / Poruke / Događaji / Sačuvano / Moji bendovi. Ikonica za bendove je `Guitar` (promenjena sa `Users` na zahtev).

**Izbačena:** stara `Navbar` komponenta (thinned u top bar za nelogovane stranice).

### 3. Matching feature (23. april)

**Plan:** [`2026-04-23-musician-matching.md`](../plans/2026-04-23-musician-matching.md)

Pravi peer matching (do sada je postojao samo musician→band matching koji je davao band admine — zbunjujuće).

**Nove javne API stvari u `lib/matching.ts`:**
- `scoreMusicianPair(viewer, candidate)` — pure, sinkrona, intent-aware
- `getMusicianMatchesBatch(viewerId, candidateIds)` — fetch + score u dva query-ja
- `getRecommendedMusicians(viewerId, limit, poolSize)` — već sortirano, za dashboard

**Težine (sum 100):** žanrovi 25, intent 20, lokacija 20, instrumenti 15, iskustvo 12, dostupnost 8.
**Intent-aware ponašanje:**
- `BAND`/`JAM_SESSION` na obe strane → nagrađuje *komplementarne* instrumente
- `TEACHING` na bilo kojoj strani → nagrađuje isti instrument + veći gap iskustva
- Neutralni fallback (0.5) kad je bilo koja strana bez podataka

**Gde se prikazuje:**
- **Search**: svaka muzičar-kartica na `/pretraga` ima match bar (korisnik isključen iz rezultata)
- **Profile detail**: `MatchCard` komponenta između hero-a i tabova na `/profil/[id]` (samo za druge korisnike, samo kad si ulogovan)

### 4. Dashboard redesign (24. april)

**Plan:** [`2026-04-24-dashboard-redesign.md`](../plans/2026-04-24-dashboard-redesign.md)

**Pre:** 4 vanity stat kartice (Preporuke/Poruke/Pregledi/U gradu) + zbunjujuća "Preporučeno za tebe" sekcija (band admini) + "Novo u gradu" sekcija.

**Sada:**
- `<InboxStrip>` strip na vrhu — pending invites / unread messages / new reviews. Krije se kad je sve 0.
- **Preporučeni muzičari** — pravi peer match (`getRecommendedMusicians`), sortirano po score-u, `MatchCard` bar na svakoj kartici
- **Događaji ove nedelje u {grad}** — next 7 dana (`getUpcomingEventsInCity`)
- **Moji bendovi** — ostalo
- **Otvoreni poslovi u bendovima u {grad}** — `getBandOpeningsInCity`, sortirano po preklapanju sa user instrumentima

**Izbačeno:** 4 stat kartice, "Novo u gradu" (spojeno sa peer match-ima), stari `getMatchesForMusician` poziv (i dalje postoji u `lib/matching.ts` za moguće buduće potrebe, ali nije pozvan nigde).

### 5. Demo data — events (24. april)

18 demo događaja seed-ovano za testiranje filtera: 6 gradova (Beograd, Novi Sad, Niš, Kragujevac, Subotica, Čačak), svih 5 tipova (JAM_SESSION, GIG, REHEARSAL, AUDITION, WORKSHOP), sa GOING RSVP-ovima.
Dodata `pnpm seed` skripta (ranije nije postojala).

### 6. Profile redesign + UI polish (19-22. april)

Kroz više iteracija:
- Profil preuređen u 4 taba (Pregled / Mediji / Oprema & Kontakt / Recenzije)
- Bio premešten u hero karticu (Instagram-style)
- Avatar sa crop-om (1:1 round, `react-easy-crop`)
- Image crop (9:16) za media
- Light theme fix (zamenjene hardkodovane `white/` klase sa theme-aware `bg-card`/`bg-secondary`)
- Structured `EquipmentEditor` (kategorija + brand/model)
- Novi fieldovi na profilu: `birthYear`, `gender`, `musicEducation`, `commitment`, `travelRadius`
- `View Transition API` circular reveal za theme toggle
- `sr-Latn` lokale umesto `sr` (ranije je davalo ćirilicu u datumima)
- `Pencil` ikonica pored "Izmeni profil" dugmeta
- Read-only resend email stranica (input je uklonjen radi anti-enumeration)

### 7. Bug fixevi

- **Self-message/like blokiran** (`getOrCreateConversation` proverava `session.user.id !== otherUserId`)
- **FAILED video auto-cleanup** — setTimeout 5s + startup sweep za stale FAILED stariji od 1 min
- **Middleware body limit** — `/api/upload` isključen iz middleware matcher-a (bio je 10MB limit)
- **Cursor-pointer globalno** — `cursor-pointer` dodato u `Button` base klasu (Tailwind v4 preflight ga uklanja)
- **Resend 403 "domain not verified"** — `FROM_ADDRESS` prebačen na `onboarding@resend.dev`
- **Verify link redirect na /prijava** — `/verifikuj-email/[token]` dodat u middleware public prefixes

---

## 🗂️ Novi fajlovi/komponente u ovoj fazi

### Komponente
- `components/onboarding/wizard.tsx` + `progress-header.tsx` + `steps/step-*.tsx` (4 koraka)
- `components/layout/sidebar.tsx` + `bottom-tab-bar.tsx` + `more-sheet.tsx` + `theme-toggle.tsx`
- `components/profile/match-card.tsx` — 6-factor breakdown na profilu drugog korisnika
- `components/profile/profile-tabs.tsx` — 4-tab UI
- `components/profile/equipment-editor.tsx` — strukturisani editor
- `components/dashboard/inbox-strip.tsx` — urgent items strip
- `components/ui/image-crop-dialog.tsx` — reusable crop dialog

### Libs / utils
- `lib/nav-items.ts` — shared nav conf
- `lib/onboarding.ts` — Zod šeme + `getInitialStep`
- `lib/equipment.ts` — parse/serialize equipment JSON
- `lib/matching.ts` — prošireno sa `scoreMusicianPair` + `getMusicianMatchesBatch` + `getRecommendedMusicians`

### Actions
- `actions/onboarding.ts` — `saveOnboardingStep`, `completeOnboarding`
- `actions/events.ts` — prošireno sa `getUpcomingEventsInCity`
- `actions/band.ts` — prošireno sa `getBandOpeningsInCity`

---

## 🎯 Šta radi, šta ostaje

### ✅ Radi
- Registracija → verifikacija email-a → onboarding wizard → dashboard
- Pretraga muzičara sa match % na svakoj kartici
- Profil drugog korisnika sa MatchCard breakdownom
- Događaji sa filtrima po gradu + tipu (18 seeded demo events)
- Dashboard sa inbox strip + peer matches + events ove nedelje + moji bendovi + band openings
- Bendovi, invites, RSVP, poruke, saved profiles, recenzije, reports

### ⚠️ Preostalo iz audita
- Admin/superuser panel (nije tražen, `izuzmi 5` od korisnika)
- ARIA labels sweep (accessibility)
- `<img>` → Next `<Image>` migracija (perf — dashboard je trenutno mešan)
- Dubinski QA prema `docs/qa/user-test-plan.md` (118 testova, nije sistematski prošeto)

### Smelly spots za kasnije
- `getMatchesForMusician` (musician→band) postoji u `lib/matching.ts` ali nigde se ne poziva nakon dashboard redesign-a. Odluka: ne briši odmah — možda treba band discovery na `/pretraga?tab=bands`.
- Kad je više od 50 onboarded usera: `getRecommendedMusicians` pool je sada `createdAt: desc` (najnoviji) — trebaće bolji shortlist filter (grad / žanr pre match-ovanja).
- Na profilu stranice fetch-ujemo kandidat dva puta: `getPublicProfile` + `getMusicianMatchesBatch` interno. Rešiti sa `scoreAgainstLoadedCandidate(viewerId, profile)` varijantom ako to postane hot path.

---

## 🔧 Razvojni lifehacks / konvencije

- **Commit konvencija:** `<type>(<scope>): <opis>` na srpskom. **Nema `Co-Authored-By`** (user zahtev — feedback memory `feedback_commits.md`).
- **Seed:** `pnpm seed` (od ove sesije, skripta je dodata). Idempotentno.
- **Type-check:** `pnpm --filter web type-check` (ili `cd apps/web && pnpm type-check`). Ne postoji test suite.
- **Smoke skripte:** ad-hoc tsx fajlovi u `apps/web/scripts/`, uvek obrisati po završetku. Pokretaju se kroz `--env-file=.env --env-file-if-exists=.env.local`.
- **Dev server:** `pnpm dev` (custom Next + Socket.io server u `custom-server.ts`).
- **Demo login:** `demo1@bandmatch.test` / `Demo123!` (Milica, Beograd, Vokal, Advanced).
