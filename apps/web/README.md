# BandMatch — web

Next.js aplikacija za BandMatch platformu. Custom server (Socket.io) umesto standardne Next start komande.

## Pokretanje

```bash
pnpm install
pnpm prisma migrate dev
pnpm seed
pnpm dev
```

Aplikacija sluša na <http://localhost:3000>.

Demo nalog (admin po default-u kroz `ADMIN_EMAILS`): `demo1@bandmatch.test` / `Demo123!`

## Struktura

```
app/
  (admin)/    — admin panel rute (/admin, /admin/prijave, /admin/korisnici, /admin/audit)
  (app)/      — main app rute (/dashboard, /pretraga, /profil, /bend, /dogadjaji, /poruke, /sacuvano, /podesavanja, /onboarding)
  (auth)/     — auth flow (/prijava, /registracija, /verifikuj-email, /zaboravljena-lozinka, /nova-lozinka, /potvrdi-novi-email, /proveri-email)
  api/        — auth + upload endpoint-i
  banovan/    — javna stranica za banovane usere
  skola/      — public school partner pages
actions/      — server actions
components/   — UI komponente (admin, band, dashboard, layout, messaging, onboarding, profile, search, shared, ui)
lib/          — helperi (auth, db, matching, onboarding, email, equipment, nav-items, admin)
prisma/       — schema + migracije + seed
emails/       — React Email templati (Resend)
hooks/        — React hooks
custom-server.ts  — Next.js + Socket.io server entrypoint
middleware.ts     — auth + onboarding + admin guards
```

## Glavne funkcionalnosti

- **Auth:** registracija, email verifikacija, forgot/reset password, NextAuth v5 sa `tokenVersion` validacijom (ban invalidira aktivne sesije)
- **Onboarding wizard:** 4 koraka (non-skippable), partial save, middleware enforcement
- **Profil:** 4 taba (Pregled / Mediji / Oprema & Kontakt / Recenzije), avatar crop (1:1), media crop (9:16), strukturirani equipment editor
- **Matching:** 6-faktorski peer matching (žanr 25, intent 20, lokacija 20, instrument 15, iskustvo 12, dostupnost 8); intent-aware (BAND/JAM nagrađuje komplementarne instrumente, TEACHING nagrađuje gap iskustva)
- **Pretraga muzičara** sa match karticama i filterima (grad, žanr, instrument)
- **Bendovi:** kreiranje, članovi (ADMIN/MEMBER role), invite-ovi, audicije
- **Događaji:** 5 tipova (JAM_SESSION, GIG, REHEARSAL, AUDITION, WORKSHOP), RSVP (GOING/INTERESTED/NOT_GOING), filtri po gradu + tipu
- **Poruke:** Socket.io real-time, conversations + participants
- **Sačuvano** (saved profiles), **recenzije**, **report-i** (polymorphic: USER/MEDIA/REVIEW/EVENT)
- **Admin panel (`/admin`):** queue prijava sa filterima, user list, user detail (5 tabova), audit log, akcije (warn/ban/unban/hide/cancel/resolve/dismiss/markReviewed), email notifikacije za ban/unban
- **School partnerships:** SuperVoice integracija, verified učenici sa znakom u zajednici

Detalji admin panela: [`../../docs/admin-panel.md`](../../docs/admin-panel.md)
Sesijski handoffs: [`../../docs/superpowers/sessions/`](../../docs/superpowers/sessions/)
Plan-ovi i design spec-ovi: [`../../docs/superpowers/plans/`](../../docs/superpowers/plans/) · [`../../docs/superpowers/specs/`](../../docs/superpowers/specs/)

## Skripte

```bash
pnpm dev          # development (custom-server.ts sa Socket.io)
pnpm build        # production build
pnpm start        # production server (node custom-server.js)
pnpm seed         # seed demo podataka (idempotentno; 18 demo events, demo profili, admin user, demo prijave)
pnpm type-check   # TypeScript provera (tsc --noEmit)
pnpm check        # Biome format + lint (write)
pnpm format       # Biome format only
pnpm lint         # ESLint
pnpm knip         # detect unused exports
```

## Environment

Vidi [`../../.env.example`](../../.env.example) za pun spisak. Ključne varijable:

- `DATABASE_URL` + `DIRECT_URL` — Postgres (Neon)
- `AUTH_SECRET` — NextAuth signing key (generiši sa `openssl rand -base64 32`)
- `RESEND_API_KEY` — transactional email
- `ADMIN_EMAILS` — comma-separated lista emaila koji se promovišu u admin pri sledećem login-u (idempotent, samo prvi put)
- `NEXT_PUBLIC_APP_URL` — base URL za email link-ove

## Verifikacija promena (bez test suite-a)

Projekat trenutno nema automatske testove. Standardna verifikacija posle netrivijalne izmene:

```bash
pnpm type-check                    # mora proći
pnpm --filter web prisma migrate dev --name <slug>   # posle schema promene
pnpm dev                           # + browser smoke za UI/UX
```

Ad-hoc tsx skripte za netrivijalnu server logiku idu u `scripts/` (briši ih po završetku).
