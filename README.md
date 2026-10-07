# BandMatch

Platforma za povezivanje muzičara u Srbiji — bendovi, jam sesije, audicije, nastupi. Match algoritam po žanru, instrumentu, gradu i nivou iskustva.

## Struktura

Monorepo (pnpm workspaces + Turbo):

- `apps/web` — Next.js aplikacija sa custom serverom (Socket.io)
- `docs/` — projekt dokumentacija
  - `admin-panel.md` — admin panel (Faza 1: moderacija, Faza 2: support tooling backlog)
  - `superpowers/sessions/` — sesijski handoffs između development perioda
  - `superpowers/plans/` — implementacioni plan-ovi po feature-u
  - `superpowers/specs/` — design spec-ovi po feature-u
  - `qa/user-test-plan.md` — manual QA checklist
  - `strategy/` — poslovna strategija (npr. freemium model sa SuperVoice-om)

## Tech stack

- **Frontend:** Next.js 15 (App Router) · React 19 · TypeScript · TailwindCSS 4 · shadcn/ui · Lucide ikone
- **Backend:** Prisma 7 + Postgres (Neon) · NextAuth v5 (JWT + custom tokenVersion) · Socket.io (poruke, live notifikacije)
- **Email:** Resend + React Email templati
- **Media:** Sharp (image processing), FFmpeg (video transcoding)

## Setup

```bash
pnpm install
cp .env.example apps/web/.env.local   # popuni vrednosti
pnpm --filter web prisma migrate dev
pnpm --filter web seed
pnpm dev
```

Aplikacija sluša na <http://localhost:3000>.

Demo nalog (sa admin pristupom): `demo1@bandmatch.test` / `Demo123!`

## Korisne komande

```bash
pnpm dev                          # development (custom server + Socket.io)
pnpm --filter web type-check      # TypeScript provera
pnpm --filter web check           # Biome format + lint (write)
pnpm --filter web lint            # ESLint
pnpm --filter web seed            # seed demo podaci (idempotentno)
pnpm --filter web knip            # detect unused exports
```

Detalji aplikacije: [`apps/web/README.md`](apps/web/README.md).
