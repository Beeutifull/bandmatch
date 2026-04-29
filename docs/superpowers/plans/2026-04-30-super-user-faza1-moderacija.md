# Super-User Faza 1 — Moderacija: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementirati admin/moderacioni panel: warn/ban user-a, hide pojedinačnog content-a (media/review/event), polymorphic Report queue sa drawer-om i akcijama, audit log, in-app + email notifikacije.

**Architecture:**
- Single boolean `User.isAdmin` (bootstrapping iz `ADMIN_EMAILS` env-a u NextAuth `signIn` callback-u).
- Hide-but-preserve cascading: `bannedAt` na User-u + `hiddenAt`/`cancelledAt` flag-ovi na content modelima → query filteri u svim public read path-ovima.
- Polymorphic `Report` (`targetType` + `targetId`) zamenjuje user-only model.
- Append-only `AdminAction` table za audit log.
- Novi route group `app/(admin)/admin/...` zaštićen middleware-om i server-side `requireAdmin()` helperom.

**Tech Stack:** Next.js 15 App Router, Prisma + Postgres, NextAuth v5, React Server Components, `lucide-react` ikone, `sonner` toasts, Resend za emailove, shadcn/ui (Sheet/AlertDialog/Tabs).

**Verification model (BandMatch nema test suite):**
- `pnpm --filter web type-check` posle svake netrivijalne izmene.
- `pnpm --filter web prisma migrate dev --name <slug>` posle schema izmena.
- Ad-hoc `tsx` skripte u `apps/web/scripts/` za netrivijalnu server logiku (npr. ban cascade) — **briši ih posle svake task-e**.
- Dev server (`pnpm dev`) + browser smoke za UI.
- Demo login: `demo1@bandmatch.test` / `Demo123!`.

**Spec referenca:** `docs/superpowers/specs/2026-04-30-super-user-moderacija-design.md`

**Commit konvencija:** `<type>(<scope>): <opis>` na srpskom. **Bez Co-Authored-By Claude.**

---

## Task 1: Schema migracija — User/Warning/AdminAction polja

**Files:**
- Modify: `apps/web/prisma/schema.prisma` (add User polja, add Warning, AdminAction modeli + enum)

- [ ] **Step 1: Dodaj nova polja na `model User`**

Otvori `apps/web/prisma/schema.prisma`, lociraj `model User { ... }` (linija ~54), dodaj polja **iznad `@@map("user")`**:

```prisma
  isAdmin       Boolean   @default(false) @map("is_admin")
  bannedAt      DateTime? @map("banned_at")
  bannedReason  String?   @map("banned_reason") @db.Text
  bannedById    String?   @map("banned_by_id")
  warningCount  Int       @default(0) @map("warning_count")

  bannedBy      User?     @relation("bannedBy", fields: [bannedById], references: [id])
  bannedUsers   User[]    @relation("bannedBy")
  warnings      Warning[]
  warningsIssued Warning[] @relation("warningIssuer")
  adminActions  AdminAction[] @relation("adminActor")

  @@index([bannedAt])
```

- [ ] **Step 2: Dodaj `Warning` model**

Na kraj fajla (pre poslednjeg enum-a):

```prisma
model Warning {
  id         String   @id @default(cuid())
  userId     String   @map("user_id")
  reason     String   @db.Text
  issuedById String   @map("issued_by_id")
  createdAt  DateTime @default(now()) @map("created_at")

  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  issuedBy   User     @relation("warningIssuer", fields: [issuedById], references: [id])

  @@index([userId, createdAt])
  @@map("warning")
}
```

- [ ] **Step 3: Dodaj `AdminAction` model + enum**

Pored Warning modela:

```prisma
model AdminAction {
  id         String          @id @default(cuid())
  actorId    String          @map("actor_id")
  action     AdminActionType
  targetType String          @map("target_type")
  targetId   String          @map("target_id")
  reason     String?         @db.Text
  metadata   Json?
  createdAt  DateTime        @default(now()) @map("created_at")

  actor      User            @relation("adminActor", fields: [actorId], references: [id])

  @@index([actorId, createdAt])
  @@index([targetType, targetId])
  @@index([createdAt])
  @@map("admin_action")
}

enum AdminActionType {
  WARN
  BAN
  UNBAN
  HIDE_MEDIA
  UNHIDE_MEDIA
  HIDE_REVIEW
  UNHIDE_REVIEW
  CANCEL_EVENT
  RESTORE_EVENT
  RESOLVE_REPORT
  DISMISS_REPORT
  MARK_REVIEWED
}
```

- [ ] **Step 4: Pokreni migraciju**

Run: `cd apps/web && pnpm prisma migrate dev --name super_user_phase1_users`
Expected: Migration creates `warning`, `admin_action` tables + alters `user` table. Prisma Client se regeneriše.

- [ ] **Step 5: Type-check**

Run: `pnpm --filter web type-check`
Expected: PASS (postojeći kod ne koristi nova polja pa ne sme ništa da pukne).

- [ ] **Step 6: Commit**

```bash
git add apps/web/prisma/schema.prisma apps/web/prisma/migrations
git commit -m "feat(schema): admin polja na user + Warning + AdminAction modeli"
```

---

## Task 2: Schema migracija — polymorphic Report + hide flagovi

**Files:**
- Modify: `apps/web/prisma/schema.prisma` (Report extend, Media/Review/Event hide fields)

- [ ] **Step 1: Extend `Report` model**

Lociraj `model Report` (linija ~451), promeni u:

```prisma
model Report {
  id         String           @id @default(cuid())
  reporterId String           @map("reporter_id")
  reportedId String           @map("reported_id")
  targetType ReportTargetType @default(USER) @map("target_type")
  targetId   String           @map("target_id")
  reason     ReportReason
  details    String?          @db.Text
  status     ReportStatus     @default(PENDING)
  createdAt  DateTime         @default(now()) @map("created_at")
  resolvedAt DateTime?        @map("resolved_at")

  reporter User @relation("reporter", fields: [reporterId], references: [id])
  reported User @relation("reported", fields: [reportedId], references: [id])

  @@index([status, createdAt])
  @@index([targetType, targetId])
  @@index([reportedId])
  @@map("report")
}

enum ReportTargetType {
  USER
  MEDIA
  REVIEW
  EVENT
}
```

- [ ] **Step 2: Dodaj hide polja na `Media`**

Lociraj `model Media` (linija ~258), dodaj iznad `@@index`:

```prisma
  hiddenAt     DateTime? @map("hidden_at")
  hiddenById   String?   @map("hidden_by_id")
  hiddenReason String?   @map("hidden_reason") @db.Text
```

- [ ] **Step 3: Dodaj hide polja na `Review`**

Lociraj `model Review` (linija ~433), dodaj iznad `@@map`:

```prisma
  hiddenAt     DateTime? @map("hidden_at")
  hiddenById   String?   @map("hidden_by_id")
  hiddenReason String?   @map("hidden_reason") @db.Text
```

- [ ] **Step 4: Dodaj cancelled polja na `Event`**

Lociraj `model Event` (linija ~340), dodaj iznad `@@map`:

```prisma
  cancelledAt     DateTime? @map("cancelled_at")
  cancelledById   String?   @map("cancelled_by_id")
  cancelledReason String?   @map("cancelled_reason") @db.Text
```

- [ ] **Step 5: Migracija sa data fix-up za postojeće Reports**

Run: `cd apps/web && pnpm prisma migrate dev --name super_user_phase1_polymorphic --create-only`

Otvori novonastalu migration `.sql` fajl. Posle `ALTER TABLE "report" ADD COLUMN "target_id" TEXT NOT NULL DEFAULT ''`, dodaj **pre** odgovarajuće `ALTER COLUMN ... SET NOT NULL` (ako Prisma generiše dva koraka):

```sql
-- Backfill: postojeći reports su user-targeting
UPDATE "report" SET "target_id" = "reported_id", "target_type" = 'USER' WHERE "target_id" = '';
```

Ako Prisma generiše `target_id` kao `NOT NULL` direktno bez default-a, prebaci na: dodaj kao nullable, backfill, set NOT NULL. Manualno editovanje SQL-a je u redu — nema produkcionih podataka.

Run: `pnpm prisma migrate dev` (apply)
Expected: migracija primenjena, type-i regenerisani.

- [ ] **Step 6: Type-check**

Run: `pnpm --filter web type-check`
Expected: postojeći `actions/reports.ts` će verovatno **fail-ovati** jer `createReport` ne setuje `targetType`/`targetId`. Ovo je očekivano i rešavamo u Step 7.

- [ ] **Step 7: Fix `actions/reports.ts` `createReport`**

Otvori `apps/web/actions/reports.ts`. Pronađi `createReport` funkciju. Prošeti kroz signature i call sa client side-a — trenutno prima `{ reportedId, reason, details? }`. Promeni signature na:

```ts
export async function createReport(input: {
  reportedId: string;            // vlasnik problematičnog content-a
  reason: ReportReason;
  details?: string;
  targetType?: ReportTargetType; // default USER
  targetId?: string;             // default == reportedId
}) {
  // ... validacija ...
  const targetType = input.targetType ?? "USER";
  const targetId = input.targetId ?? input.reportedId;
  await db.report.create({
    data: {
      reporterId: session.user.id,
      reportedId: input.reportedId,
      targetType,
      targetId,
      reason: input.reason,
      details: input.details,
    },
  });
}
```

Importi: `import type { ReportReason, ReportTargetType } from "@prisma/client";`

- [ ] **Step 8: Type-check**

Run: `pnpm --filter web type-check`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add apps/web/prisma/schema.prisma apps/web/prisma/migrations apps/web/actions/reports.ts
git commit -m "feat(schema): polymorphic Report + hide/cancelled flagovi"
```

---

## Task 3: `lib/admin.ts` helperi + ENV admin promotion

**Files:**
- Create: `apps/web/lib/admin.ts`
- Modify: `apps/web/lib/auth.ts` (signIn callback extension)
- Modify: `.env.example` (dokumentacija ENV var-a)

- [ ] **Step 1: Pročitaj `apps/web/lib/auth.ts`**

Otvori `apps/web/lib/auth.ts`. Lociraj `signIn` callback (NextAuth callbacks blok). Ako ne postoji `signIn` callback — dodaj ga; ako postoji — extend-uj.

- [ ] **Step 2: Dodaj admin promotion + ban check u signIn callback**

U `signIn` callback-u (posle uobičajenih provera), dodaj:

```ts
// Admin promotion iz ENV liste
const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const userEmail = user.email?.toLowerCase();
if (userEmail && adminEmails.includes(userEmail)) {
  const dbUser = await db.user.findUnique({
    where: { email: userEmail },
    select: { id: true, isAdmin: true },
  });
  if (dbUser && !dbUser.isAdmin) {
    await db.user.update({
      where: { id: dbUser.id },
      data: { isAdmin: true },
    });
  }
}

// Ban blokada
const banCheck = await db.user.findUnique({
  where: { email: userEmail ?? "" },
  select: { bannedAt: true },
});
if (banCheck?.bannedAt) {
  return false; // NextAuth interpretira false kao "denied" → frontend handler hvata error
}
```

- [ ] **Step 3: Dodaj `isAdmin` u JWT/session callback**

U istom `auth.ts` u `jwt` callback-u (ili gde god se JWT puni iz user-a) dodaj `token.isAdmin = dbUser.isAdmin` i u `session` callback `session.user.isAdmin = token.isAdmin as boolean`. Update tip `Session` (ako je proširen) u `types/next-auth.d.ts` ili gde već postoji augmentation:

```ts
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      isAdmin: boolean;
    } & DefaultSession["user"];
  }
}
```

- [ ] **Step 4: Kreiraj `lib/admin.ts`**

```ts
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import type { AdminActionType, Prisma } from "@prisma/client";

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || !session.user.isAdmin) {
    notFound();
  }
  return session.user;
}

export async function isAdminViewer(): Promise<boolean> {
  const session = await auth();
  return Boolean(session?.user?.isAdmin);
}

export async function logAdminAction(input: {
  actorId: string;
  action: AdminActionType;
  target: { type: "user" | "media" | "review" | "event" | "report"; id: string };
  reason?: string;
  metadata?: Prisma.JsonObject;
  tx?: Prisma.TransactionClient;
}): Promise<void> {
  const client = input.tx ?? db;
  await client.adminAction.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      targetType: input.target.type,
      targetId: input.target.id,
      reason: input.reason,
      metadata: input.metadata,
    },
  });
}
```

- [ ] **Step 5: Dodaj ENV var u `.env.example`**

```
# Comma-separated email-ovi koji se automatski promovišu u admin pri signin-u.
ADMIN_EMAILS=demo1@bandmatch.test
```

Takođe dodaj u lokalni `.env.local` (ne commit-ovati). Postavi `ADMIN_EMAILS=demo1@bandmatch.test`.

- [ ] **Step 6: Type-check**

Run: `pnpm --filter web type-check`
Expected: PASS.

- [ ] **Step 7: Smoke — admin promo prilikom signIn-a**

```bash
pnpm dev
```

Loguj se kao `demo1@bandmatch.test` / `Demo123!`. Posle login-a, u drugom terminalu:

```bash
cd apps/web && pnpm prisma studio
```

Otvori `user` tabelu, proveri da `demo1@bandmatch.test` ima `is_admin = true`.

- [ ] **Step 8: Commit**

```bash
git add apps/web/lib/admin.ts apps/web/lib/auth.ts apps/web/types/next-auth.d.ts apps/web/.env.example
git commit -m "feat(auth): admin promo iz ADMIN_EMAILS + ban check u signin"
```

---

## Task 4: Middleware admin guard + `/banovan` stranica

**Files:**
- Modify: `apps/web/middleware.ts` (admin route guard)
- Create: `apps/web/app/banovan/page.tsx` (public route, prikazuje razlog ban-a)

- [ ] **Step 1: Dodaj `/banovan` u `publicRoutes`**

Otvori `apps/web/middleware.ts`. Lociraj `publicRoutes` array (linija 5). Dodaj `"/banovan"`:

```ts
const publicRoutes = ["/", "/prijava", "/registracija", "/o-platformi", "/za-skole", "/banovan"];
```

- [ ] **Step 2: Dodaj admin route guard ispod onboarding bloka**

U `middleware.ts`, posle onboarding `if`-a (linija ~62), pre `return NextResponse.next()`:

```ts
if (pathname.startsWith("/admin")) {
  const userId = req.auth.user?.id;
  if (!userId) {
    return new NextResponse(null, { status: 404 });
  }
  const adminCheck = await db.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true },
  });
  if (!adminCheck?.isAdmin) {
    return new NextResponse(null, { status: 404 });
  }
}
```

(404 ne 403 — stealth.)

- [ ] **Step 3: Kreiraj `/banovan` stranicu**

```tsx
// apps/web/app/banovan/page.tsx
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PageProps {
  searchParams: Promise<{ reason?: string }>;
}

export default async function BanovanPage({ searchParams }: PageProps) {
  const { reason } = await searchParams;
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle>Nalog je banovan</CardTitle>
          <CardDescription>Tvoj BandMatch nalog je suspendovan od strane administracije.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {reason ? (
            <div>
              <p className="text-sm text-muted-foreground">Razlog:</p>
              <p className="text-sm">{reason}</p>
            </div>
          ) : null}
          <p className="text-sm text-muted-foreground">
            Ako misliš da je greška, javi nam na{" "}
            <a className="underline" href="mailto:support@bandmatch.app">support@bandmatch.app</a>.
          </p>
          <Link href="/" className="text-sm underline">Nazad na početnu</Link>
        </CardContent>
      </Card>
    </main>
  );
}
```

- [ ] **Step 4: Hook signIn fail → redirect na /banovan**

Otvori `apps/web/app/(auth)/prijava/page.tsx` (ili form fajl gde je login akcija). Pronađi catch grananje signIn rezultata. Kad se vrati error koji indicira ban (NextAuth `signIn` callback `false` → vraća error), proveri error message string i redirektuj:

```ts
const result = await signIn("credentials", { email, password, redirect: false });
if (result?.error) {
  // ako je ban — proveri u DB pre redirekta da prikažemo razlog
  const banInfo = await fetch("/api/auth/ban-status", { method: "POST", body: JSON.stringify({ email }) });
  // ... ili: kreiraj poseban server action koji vraća { banned: true, reason } za neulogovane (samo email check)
  // Za MVP: redirektuj na /banovan bez razloga, razlog se vidi posle ručnog email kontakta.
  router.push("/banovan");
  return;
}
```

**MVP simplifikacija:** preskoči razlog u URL-u za sad — banovan user dobija email sa razlogom, `/banovan` je samo "blocked" landing. Ostavi `searchParams.reason` u page-u za buduće.

- [ ] **Step 5: Type-check**

Run: `pnpm --filter web type-check`
Expected: PASS.

- [ ] **Step 6: Smoke — admin route guard**

`pnpm dev`. Loguj se kao **drugi** user (npr. `demo2@bandmatch.test`). Idi na `http://localhost:3000/admin`.
Expected: 404 stranica.

Loguj se kao `demo1@bandmatch.test` (admin). Idi na `/admin`.
Expected: 404 (jer rute još ne postoje, ali guard prošao — biće dodato u Task 5).

- [ ] **Step 7: Commit**

```bash
git add apps/web/middleware.ts apps/web/app/banovan
git commit -m "feat(auth): admin middleware guard + /banovan public stranica"
```

---

## Task 5: Admin layout + nav stavka

**Files:**
- Create: `apps/web/app/(admin)/admin/layout.tsx`
- Create: `apps/web/app/(admin)/admin/page.tsx` (placeholder dashboard)
- Modify: `apps/web/lib/nav-items.ts` (admin entry)
- Modify: `apps/web/components/layout/sidebar.tsx` (render admin entry)
- Modify: `apps/web/components/layout/more-sheet.tsx` (render admin entry)

- [ ] **Step 1: Update `lib/nav-items.ts` da podržava admin gating**

Otvori `apps/web/lib/nav-items.ts`. Promeni u:

```ts
import {
  Bookmark,
  Calendar,
  Guitar,
  LayoutDashboard,
  MessageCircle,
  Search,
  Shield,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: boolean;
  adminOnly?: boolean;
}

const baseNavItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pretraga", label: "Pretraga", icon: Search },
  { href: "/poruke", label: "Poruke", icon: MessageCircle, badge: true },
  { href: "/dogadjaji", label: "Događaji", icon: Calendar },
  { href: "/sacuvano", label: "Sačuvano", icon: Bookmark },
  { href: "/bend", label: "Moji bendovi", icon: Guitar },
];

const adminNavItem: NavItem = {
  href: "/admin",
  label: "Admin",
  icon: Shield,
  adminOnly: true,
};

export function getPrimaryNavItems(isAdmin: boolean): NavItem[] {
  return isAdmin ? [...baseNavItems, adminNavItem] : baseNavItems;
}

export const bottomTabItems: NavItem[] = [
  { href: "/dashboard", label: "Dash", icon: LayoutDashboard },
  { href: "/pretraga", label: "Pretraga", icon: Search },
  { href: "/poruke", label: "Poruke", icon: MessageCircle, badge: true },
  { href: "/dogadjaji", label: "Događaji", icon: Calendar },
];
```

- [ ] **Step 2: Update sidebar.tsx**

Otvori `apps/web/components/layout/sidebar.tsx`. Pronađi gde se importuje `primaryNavItems`. Zameni sa:

```ts
import { getPrimaryNavItems } from "@/lib/nav-items";
// ...
// Sidebar je client komponenta? Ako jeste — props joj prosleđuje server layout.
// Ako je server: const items = getPrimaryNavItems(session.user.isAdmin);
// Ako je client: prima prop `isAdmin: boolean` od parent layout-a.
```

Otvori parent layout (`app/(app)/layout.tsx`), proveri kako prosleđuje session. Ako sidebar prima session prop — dodaj `isAdmin={session.user.isAdmin}`. Ako koristi `useSession` na client-u — koristi `session.user.isAdmin` direktno u Sidebar-u i odatle pozovi `getPrimaryNavItems(isAdmin)`.

- [ ] **Step 3: Update more-sheet.tsx**

Isti pattern kao sidebar — koristi `getPrimaryNavItems(isAdmin)` umesto direct `primaryNavItems`.

- [ ] **Step 4: Kreiraj admin layout**

```tsx
// apps/web/app/(admin)/admin/layout.tsx
import Link from "next/link";
import { ReactNode } from "react";
import { ChartBarBig, FileWarning, Shield, Users, ScrollText } from "lucide-react";
import { requireAdmin } from "@/lib/admin";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="min-h-screen flex">
      <aside className="w-60 border-r border-border bg-card p-4">
        <div className="flex items-center gap-2 mb-6 text-foreground">
          <Shield className="w-5 h-5" />
          <span className="font-semibold">Admin</span>
        </div>
        <nav className="space-y-1 text-sm">
          <AdminNavLink href="/admin" icon={ChartBarBig}>Pregled</AdminNavLink>
          <AdminNavLink href="/admin/prijave" icon={FileWarning}>Prijave</AdminNavLink>
          <AdminNavLink href="/admin/korisnici" icon={Users}>Korisnici</AdminNavLink>
          <AdminNavLink href="/admin/audit" icon={ScrollText}>Audit log</AdminNavLink>
        </nav>
        <div className="mt-6">
          <Link href="/dashboard" className="text-xs text-muted-foreground hover:underline">
            ← Nazad na app
          </Link>
        </div>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}

function AdminNavLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: typeof Shield;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-secondary text-foreground"
    >
      <Icon className="w-4 h-4" />
      {children}
    </Link>
  );
}
```

- [ ] **Step 5: Kreiraj placeholder `/admin` stranicu**

```tsx
// apps/web/app/(admin)/admin/page.tsx
export default function AdminDashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Admin pregled</h1>
      <p className="text-muted-foreground">Stat kartice dolaze u sledećoj fazi (Task 10).</p>
    </div>
  );
}
```

- [ ] **Step 6: Type-check**

Run: `pnpm --filter web type-check`
Expected: PASS.

- [ ] **Step 7: Smoke — admin nav vidljiv samo admin-ima**

`pnpm dev`. Login `demo1@bandmatch.test` (admin) → sidebar pokazuje **Admin** stavku → klik vodi na `/admin` placeholder.
Login `demo2@bandmatch.test` (non-admin) → nema **Admin** stavke u sidebar-u → ručno otkucaj `/admin` u URL → 404.

- [ ] **Step 8: Commit**

```bash
git add apps/web/lib/nav-items.ts apps/web/components/layout apps/web/app/\(admin\)
git commit -m "feat(admin): layout, nav stavka (Shield) + placeholder dashboard"
```

---

## Task 6: Server actions — users (warn / ban / unban + cascade)

**Files:**
- Create: `apps/web/actions/admin/users.ts`

- [ ] **Step 1: Skeleton fajl + warnUser**

```ts
// apps/web/actions/admin/users.ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { logAdminAction, requireAdmin } from "@/lib/admin";

const reasonSchema = z.string().min(5, "Razlog mora imati najmanje 5 karaktera").max(2000);

export async function warnUser(input: { userId: string; reason: string; reportId?: string }) {
  const admin = await requireAdmin();
  const reason = reasonSchema.parse(input.reason);

  await db.$transaction(async (tx) => {
    await tx.warning.create({
      data: { userId: input.userId, reason, issuedById: admin.id },
    });
    await tx.user.update({
      where: { id: input.userId },
      data: { warningCount: { increment: 1 } },
    });
    await tx.notification.create({
      data: {
        userId: input.userId,
        type: "ADMIN_WARNING",
        title: "Upozorenje od administracije",
        body: `Dobio si upozorenje: ${reason}. Ponavljanje može dovesti do bana.`,
      },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "WARN",
      target: { type: "user", id: input.userId },
      reason,
      metadata: input.reportId ? { reportId: input.reportId } : undefined,
      tx,
    });
    if (input.reportId) {
      await tx.report.update({
        where: { id: input.reportId },
        data: { status: "RESOLVED", resolvedAt: new Date() },
      });
    }
  });

  revalidatePath("/admin/prijave");
  revalidatePath(`/admin/korisnici/${input.userId}`);
}
```

**Napomena:** `ADMIN_WARNING` enum value će biti dodato u Task 17 (notifikacije). Ako Prisma type-check pukne ovde — `// @ts-expect-error pending Task 17` na liniji `type: "ADMIN_WARNING"` privremeno, **uklanja se u Task 17**. Bolja varijanta: uradi Task 17 schema migraciju **pre** ovog task-a — ali zadržavamo poredak za bolji incremental flow. Treća opcija: dodaj enum vrednost odmah u schema-u sa kratkom ad-hoc migracijom u istoj task-i.

**Praktičan recommend:** ovde, **odmah dodaj enum vrednosti** — to je 1 redak schema + auto migration. Lakše nego ts-expect-error.

- [ ] **Step 2: Dodaj NotificationType enum vrednosti**

Otvori `apps/web/prisma/schema.prisma`, lociraj `enum NotificationType` (linija ~573), dodaj na kraj:

```prisma
  ADMIN_WARNING
  CONTENT_HIDDEN
  REPORT_REVIEWED
```

Run: `cd apps/web && pnpm prisma migrate dev --name notification_admin_types`

- [ ] **Step 3: Implement banUser (cascade transakcija)**

Dodaj u isti fajl:

```ts
export async function banUser(input: { userId: string; reason: string; reportId?: string }) {
  const admin = await requireAdmin();
  const reason = reasonSchema.parse(input.reason);

  if (input.userId === admin.id) {
    throw new Error("Ne možeš banovati sopstveni nalog");
  }

  const result = await db.$transaction(async (tx) => {
    // 1) Mark user banned + bump tokenVersion
    await tx.user.update({
      where: { id: input.userId },
      data: {
        bannedAt: new Date(),
        bannedReason: reason,
        bannedById: admin.id,
        tokenVersion: { increment: 1 },
      },
    });

    // 2) Cascade: bend ADMIN handling
    const memberships = await tx.bandMember.findMany({
      where: { userId: input.userId, role: "ADMIN" },
      select: { bandId: true },
    });

    let bandsDeleted = 0;
    let bandsPromoted = 0;

    for (const { bandId } of memberships) {
      // postoji li drugi ADMIN?
      const otherAdmin = await tx.bandMember.findFirst({
        where: { bandId, userId: { not: input.userId }, role: "ADMIN" },
        select: { userId: true },
      });
      if (otherAdmin) {
        // bend već ima drugog admina, samo briši banovanog member rec u koraku 3
        continue;
      }
      // izaberi longest-tenured MEMBER
      const candidate = await tx.bandMember.findFirst({
        where: { bandId, userId: { not: input.userId }, role: "MEMBER" },
        orderBy: { joinedAt: "asc" },
        select: { userId: true },
      });
      if (candidate) {
        await tx.bandMember.update({
          where: { bandId_userId: { bandId, userId: candidate.userId } },
          data: { role: "ADMIN" },
        });
        bandsPromoted += 1;
      } else {
        // sole admin, no other members → delete band
        await tx.band.delete({ where: { id: bandId } });
        bandsDeleted += 1;
      }
    }

    // 3) Ukloni banovanog iz svih membership-a (uključujući one gde je promoted)
    await tx.bandMember.deleteMany({ where: { userId: input.userId } });

    // 4) Cancel events koje je kreirao
    const eventsCanceled = await tx.event.updateMany({
      where: { creatorId: input.userId, cancelledAt: null },
      data: {
        cancelledAt: new Date(),
        cancelledById: admin.id,
        cancelledReason: "Kreator banovan",
      },
    });

    // 5) Cancel pending invites
    const invitesCanceled = await tx.bandInvite.updateMany({
      where: {
        OR: [{ inviterId: input.userId }, { inviteeId: input.userId }],
        status: "PENDING",
      },
      data: { status: "CANCELED" },
    });

    // 6) Audit
    await logAdminAction({
      actorId: admin.id,
      action: "BAN",
      target: { type: "user", id: input.userId },
      reason,
      metadata: {
        bandsDeleted,
        bandsPromoted,
        eventsCanceled: eventsCanceled.count,
        invitesCanceled: invitesCanceled.count,
        reportId: input.reportId,
      },
      tx,
    });

    // 7) Resolve linked report
    if (input.reportId) {
      await tx.report.update({
        where: { id: input.reportId },
        data: { status: "RESOLVED", resolvedAt: new Date() },
      });
    }

    return { bandsDeleted, bandsPromoted, eventsCanceled: eventsCanceled.count };
  });

  // 8) Email send (out-of-tx, in Task 17)
  // TODO Task 17: sendBannedEmail(input.userId, reason)

  revalidatePath("/admin/prijave");
  revalidatePath("/admin/korisnici");
  revalidatePath(`/admin/korisnici/${input.userId}`);

  return result;
}
```

**Note:** proveri tačan naziv `inviterId`/`inviteeId` polja na `BandInvite` modelu (videti schema.prisma); ako se zovu drugačije (npr. `senderId`/`receiverId`), prilagodi.

- [ ] **Step 4: Implement unbanUser**

```ts
export async function unbanUser(input: { userId: string; reason?: string }) {
  const admin = await requireAdmin();

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: input.userId },
      data: {
        bannedAt: null,
        bannedReason: null,
        bannedById: null,
        tokenVersion: { increment: 1 },
      },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "UNBAN",
      target: { type: "user", id: input.userId },
      reason: input.reason,
      tx,
    });
  });

  // TODO Task 17: sendUnbannedEmail(input.userId)

  revalidatePath("/admin/korisnici");
  revalidatePath(`/admin/korisnici/${input.userId}`);
}
```

- [ ] **Step 5: Type-check**

Run: `pnpm --filter web type-check`
Expected: PASS.

- [ ] **Step 6: Smoke — ban cascade preko tsx skripte**

Kreiraj `apps/web/scripts/smoke-ban.ts`:

```ts
import { db } from "@/lib/db";
import { banUser } from "@/actions/admin/users";

// Pre pokretanja: postavi `BAN_TARGET_ID` na user ID-u koji nije admin demo1.
// NE pokreći ovu skriptu na produkciji.

async function main() {
  const targetEmail = process.env.SMOKE_TARGET_EMAIL ?? "demo3@bandmatch.test";
  const target = await db.user.findUnique({ where: { email: targetEmail } });
  if (!target) throw new Error(`No user ${targetEmail}`);

  console.log("Pre-ban state:", {
    bandsAsAdmin: await db.bandMember.count({ where: { userId: target.id, role: "ADMIN" } }),
    bandsAsAny: await db.bandMember.count({ where: { userId: target.id } }),
    eventsCreated: await db.event.count({ where: { creatorId: target.id } }),
  });

  // Mock auth: ovo NE prolazi kroz requireAdmin — zato kopiramo logiku ručno za test.
  // Bolji put: pokreni preko UI-a u browseru. Skripta je ovde samo da inspect-ujemo state.

  console.log("Skripta samo inspect-uje, ne menja state. Koristi UI da banuješ.");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
```

Run: `cd apps/web && node --env-file=.env --env-file-if-exists=.env.local --import tsx scripts/smoke-ban.ts`

**Bolje smoke testiranje:** kroz UI (Task 12). Ovde samo verifikujemo da imports rade i da vidimo state.

**Posle završetka:** obriši `scripts/smoke-ban.ts` (per konvencija).

- [ ] **Step 7: Commit**

```bash
git add apps/web/actions/admin/users.ts apps/web/prisma/schema.prisma apps/web/prisma/migrations
git commit -m "feat(admin): warnUser/banUser (cascade)/unbanUser + notif tipovi"
```

---

## Task 7: Server actions — content (hide / unhide / cancel / restore)

**Files:**
- Create: `apps/web/actions/admin/content.ts`

- [ ] **Step 1: hideMedia + unhideMedia**

```ts
// apps/web/actions/admin/content.ts
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { logAdminAction, requireAdmin } from "@/lib/admin";

const reasonSchema = z.string().min(5).max(2000);

async function notifyOwner(userId: string, what: string, reason: string) {
  await db.notification.create({
    data: {
      userId,
      type: "CONTENT_HIDDEN",
      title: "Sadržaj sakriven",
      body: `Tvoja ${what} je sakrivena od strane administracije. Razlog: ${reason}.`,
    },
  });
}

async function maybeResolveReport(reportId: string | undefined) {
  if (!reportId) return;
  await db.report.update({
    where: { id: reportId },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });
}

export async function hideMedia(input: { mediaId: string; reason: string; reportId?: string }) {
  const admin = await requireAdmin();
  const reason = reasonSchema.parse(input.reason);

  const media = await db.media.update({
    where: { id: input.mediaId },
    data: { hiddenAt: new Date(), hiddenById: admin.id, hiddenReason: reason },
    select: { userId: true, type: true },
  });

  await notifyOwner(media.userId, media.type === "IMAGE" ? "slika" : "audio/video", reason);
  await logAdminAction({
    actorId: admin.id,
    action: "HIDE_MEDIA",
    target: { type: "media", id: input.mediaId },
    reason,
    metadata: input.reportId ? { reportId: input.reportId } : undefined,
  });
  await maybeResolveReport(input.reportId);

  revalidatePath("/admin/prijave");
  revalidatePath(`/profil/${media.userId}`);
}

export async function unhideMedia(input: { mediaId: string }) {
  const admin = await requireAdmin();
  const media = await db.media.update({
    where: { id: input.mediaId },
    data: { hiddenAt: null, hiddenById: null, hiddenReason: null },
    select: { userId: true },
  });
  await logAdminAction({
    actorId: admin.id,
    action: "UNHIDE_MEDIA",
    target: { type: "media", id: input.mediaId },
  });
  revalidatePath(`/profil/${media.userId}`);
}
```

- [ ] **Step 2: hideReview + unhideReview**

Dodaj u isti fajl. Identičan pattern kao hideMedia, samo na `db.review`:

```ts
export async function hideReview(input: { reviewId: string; reason: string; reportId?: string }) {
  const admin = await requireAdmin();
  const reason = reasonSchema.parse(input.reason);

  const review = await db.review.update({
    where: { id: input.reviewId },
    data: { hiddenAt: new Date(), hiddenById: admin.id, hiddenReason: reason },
    select: { reviewerId: true, reviewedId: true },
  });

  await notifyOwner(review.reviewerId, "recenzija", reason);
  await logAdminAction({
    actorId: admin.id,
    action: "HIDE_REVIEW",
    target: { type: "review", id: input.reviewId },
    reason,
    metadata: input.reportId ? { reportId: input.reportId } : undefined,
  });
  await maybeResolveReport(input.reportId);

  revalidatePath("/admin/prijave");
  revalidatePath(`/profil/${review.reviewedId}`);
}

export async function unhideReview(input: { reviewId: string }) {
  const admin = await requireAdmin();
  const review = await db.review.update({
    where: { id: input.reviewId },
    data: { hiddenAt: null, hiddenById: null, hiddenReason: null },
    select: { reviewedId: true },
  });
  await logAdminAction({
    actorId: admin.id,
    action: "UNHIDE_REVIEW",
    target: { type: "review", id: input.reviewId },
  });
  revalidatePath(`/profil/${review.reviewedId}`);
}
```

- [ ] **Step 3: cancelEvent + restoreEvent**

```ts
export async function cancelEvent(input: { eventId: string; reason: string; reportId?: string }) {
  const admin = await requireAdmin();
  const reason = reasonSchema.parse(input.reason);

  const event = await db.event.update({
    where: { id: input.eventId },
    data: { cancelledAt: new Date(), cancelledById: admin.id, cancelledReason: reason },
    select: { creatorId: true, title: true },
  });

  await notifyOwner(event.creatorId, `događaj „${event.title}"`, reason);
  await logAdminAction({
    actorId: admin.id,
    action: "CANCEL_EVENT",
    target: { type: "event", id: input.eventId },
    reason,
    metadata: input.reportId ? { reportId: input.reportId } : undefined,
  });
  await maybeResolveReport(input.reportId);

  revalidatePath("/admin/prijave");
  revalidatePath("/dogadjaji");
  revalidatePath(`/dogadjaji/${input.eventId}`);
}

export async function restoreEvent(input: { eventId: string }) {
  const admin = await requireAdmin();
  await db.event.update({
    where: { id: input.eventId },
    data: { cancelledAt: null, cancelledById: null, cancelledReason: null },
  });
  await logAdminAction({
    actorId: admin.id,
    action: "RESTORE_EVENT",
    target: { type: "event", id: input.eventId },
  });
  revalidatePath("/dogadjaji");
  revalidatePath(`/dogadjaji/${input.eventId}`);
}
```

- [ ] **Step 4: Type-check**

Run: `pnpm --filter web type-check`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/actions/admin/content.ts
git commit -m "feat(admin): hide/unhide/cancel/restore content akcije"
```

---

## Task 8: Server actions — reports (resolve/dismiss/markReviewed) + reporter notif

**Files:**
- Create: `apps/web/actions/admin/reports.ts`

- [ ] **Step 1: Resolve/Dismiss/MarkReviewed sa reporter notif-om**

```ts
// apps/web/actions/admin/reports.ts
"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { logAdminAction, requireAdmin } from "@/lib/admin";

async function notifyReporter(reportId: string) {
  const report = await db.report.findUnique({
    where: { id: reportId },
    select: { id: true, reporterId: true },
  });
  if (!report) return;
  await db.notification.create({
    data: {
      userId: report.reporterId,
      type: "REPORT_REVIEWED",
      title: "Tvoja prijava je razmotrena",
      body: "Hvala što si nam prijavio. Tvoja prijava je razmotrena.",
    },
  });
}

export async function resolveReport(input: { reportId: string; note?: string }) {
  const admin = await requireAdmin();
  await db.$transaction(async (tx) => {
    await tx.report.update({
      where: { id: input.reportId },
      data: { status: "RESOLVED", resolvedAt: new Date() },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "RESOLVE_REPORT",
      target: { type: "report", id: input.reportId },
      reason: input.note,
      tx,
    });
  });
  await notifyReporter(input.reportId);
  revalidatePath("/admin/prijave");
}

export async function dismissReport(input: { reportId: string; note?: string }) {
  const admin = await requireAdmin();
  await db.$transaction(async (tx) => {
    await tx.report.update({
      where: { id: input.reportId },
      data: { status: "DISMISSED", resolvedAt: new Date() },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "DISMISS_REPORT",
      target: { type: "report", id: input.reportId },
      reason: input.note,
      tx,
    });
  });
  await notifyReporter(input.reportId);
  revalidatePath("/admin/prijave");
}

export async function markReportReviewed(input: { reportId: string }) {
  const admin = await requireAdmin();
  await db.$transaction(async (tx) => {
    await tx.report.update({
      where: { id: input.reportId },
      data: { status: "REVIEWED" },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "MARK_REVIEWED",
      target: { type: "report", id: input.reportId },
      tx,
    });
  });
  revalidatePath("/admin/prijave");
}
```

**Bitno:** za `resolveReport`/`dismissReport` notif ide; za `markReviewed` NE — to je samo "video sam, vraćam se kasnije". Reporter dobija notif tek kad je report zatvoren (resolved/dismissed). Provera idempotency-ja: `notifyReporter` poziva se i iz akcija u Task 6/7 (warn/ban/hide auto-resolve). Treba osigurati **jedan notif po reportu max**. Trenutna implementacija će kreirati novu notif po pozivu — fix u Step 2.

- [ ] **Step 2: Idempotent reporter notif**

Promeni `notifyReporter` da proverava postoji li već:

```ts
async function notifyReporter(reportId: string) {
  const report = await db.report.findUnique({
    where: { id: reportId },
    select: { id: true, reporterId: true, resolvedAt: true },
  });
  if (!report) return;

  // Idempotency: jedinstven po reportId u metadata-i.
  // Notification model NEMA metadata polje — koristimo `link` ili posebnu tabelu.
  // MVP rešenje: koristi `body` prefiks "[report:<id>]" i pre create-a proveri postojanje.
  const existing = await db.notification.findFirst({
    where: {
      userId: report.reporterId,
      type: "REPORT_REVIEWED",
      body: { contains: `[r:${report.id}]` },
    },
    select: { id: true },
  });
  if (existing) return;

  await db.notification.create({
    data: {
      userId: report.reporterId,
      type: "REPORT_REVIEWED",
      title: "Tvoja prijava je razmotrena",
      body: `[r:${report.id}] Hvala što si nam prijavio. Tvoja prijava je razmotrena.`,
    },
  });
}
```

**Tradeoff napomena:** `[r:<id>]` u body-ju je hack ali izbegava schema migraciju za samo idempotency. Ako kasnije dodajemo `Notification.metadata Json?` polje, prebaci. Beleška: korisnik vidi `[r:cuid]` prefix u tekstu — sakri ga u render-u (Notification UI će strip-ovati `^\[r:[^\]]+\]\s*` prefix kad postoji).

- [ ] **Step 3: Refactor `notifyReporter` da bude reusable**

Pomeri `notifyReporter` u `lib/admin.ts` da ga mogu pozvati iz `actions/admin/users.ts` i `actions/admin/content.ts` (warn/ban/hide auto-resolve). U Task 6 i 7 zameni inline `tx.report.update({ status: RESOLVED })` na poziv `await maybeResolveReportAndNotify(reportId, tx)` helper-a.

```ts
// dodatak u lib/admin.ts
export async function maybeResolveReportAndNotify(
  reportId: string | undefined,
  tx?: Prisma.TransactionClient
) {
  if (!reportId) return;
  const client = tx ?? db;
  await client.report.update({
    where: { id: reportId },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });
  // Notif ide van transakcije da ne blokira; kreiraj ga kao non-tx call posle commit-a:
  // Implementer poziva ovaj helper iz tx, a posle await tx-a poziva notifyReporter(reportId).
}
```

**Praktično rešenje:** ostavi `maybeResolveReport` (samo update) u `actions/admin/content.ts` i `actions/admin/users.ts`, a `notifyReporter` poziv premesti **van transakcije** posle `db.$transaction(...)` poziva. Ažuriraj funkcije iz Task 6/7 da posle tx-a, ako je `reportId` postavljen, pozovu `notifyReporter(reportId)`.

Refactor:
1. Premesti `notifyReporter` (idempotent verzija iz Step 2) u `lib/admin.ts` kao **export**.
2. U `actions/admin/users.ts` i `actions/admin/content.ts`: posle `await db.$transaction(...)`, ako `input.reportId`, poziv `await notifyReporter(input.reportId)`.

- [ ] **Step 4: Type-check**

Run: `pnpm --filter web type-check`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/actions/admin apps/web/lib/admin.ts
git commit -m "feat(admin): report resolve/dismiss/markReviewed + idempotent notif"
```

---

## Task 9: Query filteri — sakrivanje banovanih i hidden content-a

**Files (modify):**
- `apps/web/lib/matching.ts`
- `apps/web/actions/musicians.ts`
- `apps/web/actions/events.ts`
- `apps/web/actions/band.ts`
- `apps/web/lib/profile.ts`
- `apps/web/app/(app)/profil/[id]/page.tsx`
- `apps/web/actions/messages.ts` — block new conversation creation

- [ ] **Step 1: Lista mesta za filter**

Pre touchanja koda, grep:

```bash
grep -rn 'db.user.find\|prisma.user.find\|db.media.find\|prisma.media.find\|db.review.find\|prisma.review.find\|db.event.find\|prisma.event.find' apps/web/lib apps/web/actions apps/web/app | grep -v 'admin\|test\|.spec\.' | tee /tmp/queries.txt
```

Pregledaj `/tmp/queries.txt` — svaki rezultat treba da ima `bannedAt: null` (na User-u) ili `hiddenAt: null` (Media/Review) ili `cancelledAt: null` (Event), **osim** admin actions ili owner-self queries.

- [ ] **Step 2: `lib/matching.ts` — exclude banned candidates**

Otvori `apps/web/lib/matching.ts`. Pronađi `getRecommendedMusicians` (i druge funkcije sa `db.user.findMany` candidate query-jem). Dodaj na svaki where:

```ts
where: {
  // ...existing...
  bannedAt: null,
}
```

- [ ] **Step 3: `actions/musicians.ts` — search filter**

Pronađi search/list query-je. Dodaj `bannedAt: null` na where klauzulu User-a.

- [ ] **Step 4: `actions/events.ts` — exclude cancelled events**

Pronađi `getUpcomingEventsInCity`, list query-je. Dodaj na where:

```ts
where: {
  // ...existing...
  cancelledAt: null,
  creator: { bannedAt: null },
}
```

- [ ] **Step 5: `actions/band.ts` — exclude bandove sa banovanim ili nestalim adminima i banovane članove**

Pronađi `getBandOpeningsInCity`. Filter band openings: bend mora imati barem jednog ne-banovanog ADMIN-a; ne dohvataj banovane potencijalne kandidate. Konzervativno: posle queries, filter u memoriji (manje izmena, ali sporije). **MVP:** dodaj `where: { members: { some: { user: { bannedAt: null }, role: "ADMIN" } } }` na band query.

- [ ] **Step 6: `lib/profile.ts` `getPublicProfile`**

Otvori, dodaj early return:

```ts
const user = await db.user.findUnique({ ... });
if (!user || user.bannedAt) return null;
```

- [ ] **Step 7: `/profil/[id]` page — 404 ako banovan**

Otvori `apps/web/app/(app)/profil/[id]/page.tsx`. Posle fetch-a profila, ako null/banned → `notFound()` (već koristi taj pattern verovatno; samo proveri).

- [ ] **Step 8: `actions/messages.ts` — block new conversation sa banovanim**

Pronađi `getOrCreateConversation`. Pre kreiranja proveri da target nije banovan:

```ts
const target = await db.user.findUnique({
  where: { id: otherUserId },
  select: { bannedAt: true },
});
if (target?.bannedAt) {
  throw new Error("Korisnik nije dostupan.");
}
```

Postojeće konverzacije (gde je banovan učesnik) ostaju vidljive drugoj strani (read-only); nove ne mogu.

- [ ] **Step 9: Media/Review render filter**

Bilo gde u `actions/musicians.ts` ili profile fetch-u dohvataš user-ovu media/recenzije — dodaj `hiddenAt: null` na where (osim ako je viewer === owner; kontrolisano u Task 14).

- [ ] **Step 10: Type-check**

Run: `pnpm --filter web type-check`
Expected: PASS.

- [ ] **Step 11: Smoke**

`pnpm dev`. Loguj se kao demo1 (admin), ručno banuj demo3 preko Prisma studio (`UPDATE user SET banned_at = NOW(), banned_reason = 'test' WHERE email = 'demo3@bandmatch.test'`). 
- Idi na `/pretraga` — demo3 ne pojavljuje se.
- Idi na `/profil/<demo3-id>` — 404.
- Pokušaj poruku ka demo3 (preko search ako vidiš dugme negde) — error.
Vrati: `UPDATE user SET banned_at = NULL, banned_reason = NULL WHERE email = 'demo3@bandmatch.test'`.

- [ ] **Step 12: Commit**

```bash
git add apps/web/lib apps/web/actions apps/web/app/\(app\)/profil
git commit -m "feat(filter): query filteri za banovane usere i sakriven content"
```

---

## Task 10: `/admin` dashboard — stat kartice

**Files:**
- Modify: `apps/web/app/(admin)/admin/page.tsx`
- Create: `apps/web/lib/admin-stats.ts`

- [ ] **Step 1: `lib/admin-stats.ts`**

```ts
import { db } from "@/lib/db";

export async function getAdminDashboardStats() {
  const [pendingReports, bannedUsers, last24hActions, totalActiveUsers] = await Promise.all([
    db.report.count({ where: { status: "PENDING" } }),
    db.user.count({ where: { bannedAt: { not: null } } }),
    db.adminAction.count({
      where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    }),
    db.user.count({ where: { bannedAt: null } }),
  ]);
  return { pendingReports, bannedUsers, last24hActions, totalActiveUsers };
}
```

- [ ] **Step 2: Update `app/(admin)/admin/page.tsx`**

```tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminDashboardStats } from "@/lib/admin-stats";

export default async function AdminDashboardPage() {
  const stats = await getAdminDashboardStats();
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Pregled</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Pending prijave" value={stats.pendingReports} />
        <StatCard label="Banovani korisnici" value={stats.bannedUsers} />
        <StatCard label="Akcije (24h)" value={stats.last24hActions} />
        <StatCard label="Aktivni korisnici" value={stats.totalActiveUsers} />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground font-normal">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 3: Type-check + Smoke**

Run: `pnpm --filter web type-check`
`pnpm dev`. `/admin` prikazuje 4 kartice sa brojevima.

- [ ] **Step 4: Commit**

```bash
git add apps/web/lib/admin-stats.ts apps/web/app/\(admin\)/admin/page.tsx
git commit -m "feat(admin): dashboard sa stat karticama"
```

---

## Task 11: `/admin/prijave` — queue lista

**Files:**
- Create: `apps/web/app/(admin)/admin/prijave/page.tsx`
- Create: `apps/web/lib/admin-reports.ts`
- Create: `apps/web/components/admin/report-row.tsx`
- Create: `apps/web/components/admin/queue-filters.tsx`

- [ ] **Step 1: `lib/admin-reports.ts` — getReportsQueue**

```ts
import { db } from "@/lib/db";
import type { ReportReason, ReportStatus, ReportTargetType } from "@prisma/client";

export interface QueueFilters {
  status?: ReportStatus;
  targetType?: ReportTargetType;
  reason?: ReportReason;
  search?: string;
}

export async function getReportsQueue(filters: QueueFilters) {
  return db.report.findMany({
    where: {
      status: filters.status,
      targetType: filters.targetType,
      reason: filters.reason,
      ...(filters.search
        ? {
            OR: [
              { reporter: { name: { contains: filters.search, mode: "insensitive" } } },
              { reported: { name: { contains: filters.search, mode: "insensitive" } } },
              { reporter: { email: { contains: filters.search, mode: "insensitive" } } },
              { reported: { email: { contains: filters.search, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      reporter: { select: { id: true, name: true, image: true } },
      reported: { select: { id: true, name: true, image: true } },
    },
    take: 100,
  });
}
```

- [ ] **Step 2: `components/admin/queue-filters.tsx` — filter chips**

```tsx
"use client";
import { useRouter, useSearchParams } from "next/navigation";

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "REVIEWED", label: "Pregledane" },
  { value: "RESOLVED", label: "Rešene" },
  { value: "DISMISSED", label: "Odbijene" },
];

export function QueueFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const current = params.get("status") ?? "PENDING";

  function setStatus(v: string) {
    const sp = new URLSearchParams(params);
    sp.set("status", v);
    router.push(`/admin/prijave?${sp.toString()}`);
  }

  return (
    <div className="flex gap-2 mb-4">
      {STATUS_OPTIONS.map((o) => (
        <button
          key={o.value}
          onClick={() => setStatus(o.value)}
          className={`px-3 py-1 rounded-full text-sm border ${
            current === o.value ? "bg-foreground text-background" : "bg-card"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
```

(Target type i reason filter — može u istu komponentu, ali za MVP samo status. Proširi u sledećoj iteraciji ako treba.)

- [ ] **Step 3: `components/admin/report-row.tsx`**

```tsx
import Link from "next/link";
import type { Report } from "@prisma/client";
import { formatDistanceToNow } from "date-fns";
import { sr } from "date-fns/locale";
import { ChevronRight } from "lucide-react";

type ReportRowProps = Report & {
  reporter: { id: string; name: string; image: string | null };
  reported: { id: string; name: string; image: string | null };
};

export function ReportRow(report: ReportRowProps) {
  return (
    <Link
      href={`/admin/prijave/${report.id}`}
      className="flex items-center justify-between gap-4 p-4 border-b hover:bg-secondary/50"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 text-sm">
          <span className={`w-2 h-2 rounded-full ${
            report.status === "PENDING" ? "bg-red-500" : "bg-muted"
          }`} />
          <span className="font-medium uppercase text-xs">{report.reason}</span>
          <span className="text-muted-foreground text-xs">{report.targetType}</span>
        </div>
        <p className="text-sm mt-1">
          <span className="text-muted-foreground">{report.reporter.name}</span>
          {" → "}
          <span>{report.reported.name}</span>
        </p>
        {report.details ? (
          <p className="text-xs text-muted-foreground mt-1 truncate">{report.details}</p>
        ) : null}
      </div>
      <div className="text-right">
        <p className="text-xs text-muted-foreground">
          {formatDistanceToNow(report.createdAt, { addSuffix: true, locale: sr })}
        </p>
        <ChevronRight className="w-4 h-4 ml-auto mt-1 text-muted-foreground" />
      </div>
    </Link>
  );
}
```

- [ ] **Step 4: `app/(admin)/admin/prijave/page.tsx`**

```tsx
import { QueueFilters } from "@/components/admin/queue-filters";
import { ReportRow } from "@/components/admin/report-row";
import { getReportsQueue } from "@/lib/admin-reports";
import type { ReportReason, ReportStatus, ReportTargetType } from "@prisma/client";

interface PageProps {
  searchParams: Promise<{
    status?: string;
    targetType?: string;
    reason?: string;
    q?: string;
  }>;
}

export default async function PrijavePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const reports = await getReportsQueue({
    status: (sp.status as ReportStatus) ?? "PENDING",
    targetType: sp.targetType as ReportTargetType | undefined,
    reason: sp.reason as ReportReason | undefined,
    search: sp.q,
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Prijave</h1>
      <QueueFilters />
      <div className="border rounded-lg bg-card">
        {reports.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">Nema prijava za prikaz.</p>
        ) : (
          reports.map((r) => <ReportRow key={r.id} {...r} />)
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Type-check + smoke**

Run: `pnpm --filter web type-check`
`pnpm dev` → `/admin/prijave` → vidiš listu (ako nema podataka, prazno; seedujemo u Task 18).

- [ ] **Step 6: Commit**

```bash
git add apps/web/lib/admin-reports.ts apps/web/components/admin apps/web/app/\(admin\)/admin/prijave
git commit -m "feat(admin): /admin/prijave queue lista sa filterima"
```

---

## Task 12: `/admin/prijave/[id]` — drawer/detail sa action toolbar

**Files:**
- Create: `apps/web/app/(admin)/admin/prijave/[id]/page.tsx`
- Create: `apps/web/components/admin/report-detail.tsx`
- Create: `apps/web/components/admin/admin-action-button.tsx` (reusable AlertDialog wrapper)
- Create: `apps/web/components/admin/target-preview.tsx`

- [ ] **Step 1: `components/admin/admin-action-button.tsx`**

```tsx
"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface AdminActionButtonProps {
  label: string;
  variant?: "default" | "destructive" | "outline";
  confirmTitle: string;
  confirmDescription: string;
  requireReason?: boolean;
  onConfirm: (reason: string) => Promise<unknown>;
}

export function AdminActionButton({
  label,
  variant = "default",
  confirmTitle,
  confirmDescription,
  requireReason = true,
  onConfirm,
}: AdminActionButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (requireReason && reason.trim().length < 5) {
      toast.error("Razlog mora imati najmanje 5 karaktera");
      return;
    }
    startTransition(async () => {
      try {
        await onConfirm(reason);
        toast.success("Akcija izvršena");
        setOpen(false);
        setReason("");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Greška");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant={variant} size="sm">{label}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirmTitle}</AlertDialogTitle>
          <AlertDialogDescription>{confirmDescription}</AlertDialogDescription>
        </AlertDialogHeader>
        {requireReason ? (
          <Textarea
            placeholder="Razlog (obavezno, min 5 karaktera)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Odustani</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={pending}>
            {pending ? "Slanje..." : "Potvrdi"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

- [ ] **Step 2: `components/admin/target-preview.tsx`**

```tsx
import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import type { ReportTargetType } from "@prisma/client";

export async function TargetPreview({
  targetType,
  targetId,
}: {
  targetType: ReportTargetType;
  targetId: string;
}) {
  switch (targetType) {
    case "USER": {
      const user = await db.user.findUnique({
        where: { id: targetId },
        select: { id: true, name: true, image: true, musicianProfile: { select: { city: true, bio: true } } },
      });
      if (!user) return <p className="text-muted-foreground">User obrisan ili nedostupan.</p>;
      return (
        <Link href={`/admin/korisnici/${user.id}`} className="flex gap-3 p-3 border rounded-md hover:bg-secondary/50">
          {user.image ? (
            <Image src={user.image} alt="" width={48} height={48} className="rounded-full" />
          ) : null}
          <div>
            <p className="font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.musicianProfile?.city}</p>
            <p className="text-sm mt-1 line-clamp-2">{user.musicianProfile?.bio}</p>
          </div>
        </Link>
      );
    }
    case "MEDIA": {
      const media = await db.media.findUnique({ where: { id: targetId }, select: { url: true, thumbnailUrl: true, type: true, title: true, hiddenAt: true } });
      if (!media) return <p className="text-muted-foreground">Media obrisana.</p>;
      return (
        <div className="border rounded-md p-3">
          <div className="aspect-video bg-secondary rounded overflow-hidden relative">
            {media.type === "IMAGE" ? (
              <Image src={media.url} alt="" fill className="object-cover" />
            ) : media.thumbnailUrl ? (
              <Image src={media.thumbnailUrl} alt="" fill className="object-cover" />
            ) : null}
          </div>
          {media.title ? <p className="text-sm mt-2">{media.title}</p> : null}
          {media.hiddenAt ? <p className="text-xs text-muted-foreground mt-1">Već sakriveno.</p> : null}
        </div>
      );
    }
    case "REVIEW": {
      const review = await db.review.findUnique({
        where: { id: targetId },
        select: { rating: true, text: true, hiddenAt: true, reviewer: { select: { name: true } } },
      });
      if (!review) return <p className="text-muted-foreground">Recenzija obrisana.</p>;
      return (
        <div className="border rounded-md p-3">
          <p className="text-sm">⭐ {review.rating} — {review.reviewer.name}</p>
          {review.text ? <p className="text-sm mt-1">{review.text}</p> : null}
          {review.hiddenAt ? <p className="text-xs text-muted-foreground mt-1">Već sakriveno.</p> : null}
        </div>
      );
    }
    case "EVENT": {
      const event = await db.event.findUnique({
        where: { id: targetId },
        select: { title: true, type: true, city: true, startsAt: true, cancelledAt: true },
      });
      if (!event) return <p className="text-muted-foreground">Događaj obrisan.</p>;
      return (
        <div className="border rounded-md p-3">
          <p className="font-medium">{event.title}</p>
          <p className="text-xs text-muted-foreground">{event.type} · {event.city}</p>
          {event.cancelledAt ? <p className="text-xs text-muted-foreground mt-1">Već otkazan.</p> : null}
        </div>
      );
    }
  }
}
```

- [ ] **Step 3: `components/admin/report-detail.tsx`**

```tsx
import { db } from "@/lib/db";
import { warnUser, banUser } from "@/actions/admin/users";
import { hideMedia, hideReview, cancelEvent } from "@/actions/admin/content";
import { resolveReport, dismissReport, markReportReviewed } from "@/actions/admin/reports";
import { AdminActionButton } from "./admin-action-button";
import { TargetPreview } from "./target-preview";

export async function ReportDetail({ reportId }: { reportId: string }) {
  const report = await db.report.findUnique({
    where: { id: reportId },
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      reported: { select: { id: true, name: true, email: true, bannedAt: true } },
    },
  });
  if (!report) return <p>Prijava ne postoji.</p>;

  const otherCount = await db.report.count({
    where: { reportedId: report.reportedId, id: { not: report.id } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Prijava — {report.reason}</h1>
        <p className="text-sm text-muted-foreground">
          {report.reporter.name} → {report.reported.name}
        </p>
        {report.details ? <p className="mt-2 text-sm">{report.details}</p> : null}
      </div>

      <section>
        <h2 className="text-sm font-semibold mb-2">Target</h2>
        <TargetPreview targetType={report.targetType} targetId={report.targetId} />
      </section>

      {otherCount > 0 ? (
        <p className="text-sm">
          Ostali reports protiv ovog usera: <strong>{otherCount}</strong>
        </p>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Akcije</h2>
        <div className="flex flex-wrap gap-2">
          {report.targetType === "USER" ? (
            <>
              <UserActions reportedId={report.reportedId} reportId={report.id} alreadyBanned={!!report.reported.bannedAt} />
            </>
          ) : null}
          {report.targetType === "MEDIA" ? (
            <AdminActionButton
              label="Sakrij media"
              variant="destructive"
              confirmTitle="Sakrij media"
              confirmDescription="Media će biti sakrivena javno. Vlasnik će dobiti notifikaciju."
              onConfirm={async (reason) => { "use server"; await hideMedia({ mediaId: report.targetId, reason, reportId: report.id }); }}
            />
          ) : null}
          {report.targetType === "REVIEW" ? (
            <AdminActionButton
              label="Sakrij recenziju"
              variant="destructive"
              confirmTitle="Sakrij recenziju"
              confirmDescription="Recenzija neće biti vidljiva javno."
              onConfirm={async (reason) => { "use server"; await hideReview({ reviewId: report.targetId, reason, reportId: report.id }); }}
            />
          ) : null}
          {report.targetType === "EVENT" ? (
            <AdminActionButton
              label="Otkaži događaj"
              variant="destructive"
              confirmTitle="Otkaži događaj"
              confirmDescription="Događaj se markira kao otkazan."
              onConfirm={async (reason) => { "use server"; await cancelEvent({ eventId: report.targetId, reason, reportId: report.id }); }}
            />
          ) : null}
          {report.targetType !== "USER" ? (
            <UserActions reportedId={report.reportedId} reportId={report.id} alreadyBanned={!!report.reported.bannedAt} secondary />
          ) : null}
          <AdminActionButton
            label="Reši (bez akcije)"
            variant="outline"
            requireReason={false}
            confirmTitle="Označi prijavu rešenom"
            confirmDescription="Reporter će dobiti notifikaciju da je prijava razmotrena."
            onConfirm={async () => { "use server"; await resolveReport({ reportId: report.id }); }}
          />
          <AdminActionButton
            label="Odbij"
            variant="outline"
            requireReason={false}
            confirmTitle="Odbij prijavu"
            confirmDescription="Prijava se markira kao odbijena (false positive)."
            onConfirm={async () => { "use server"; await dismissReport({ reportId: report.id }); }}
          />
          <AdminActionButton
            label="Pregledano"
            variant="outline"
            requireReason={false}
            confirmTitle="Označi pregledanim"
            confirmDescription="Vraćaš se kasnije; reporter ne dobija notifikaciju."
            onConfirm={async () => { "use server"; await markReportReviewed({ reportId: report.id }); }}
          />
        </div>
      </section>
    </div>
  );
}

function UserActions({
  reportedId,
  reportId,
  alreadyBanned,
  secondary,
}: {
  reportedId: string;
  reportId: string;
  alreadyBanned: boolean;
  secondary?: boolean;
}) {
  return (
    <>
      <AdminActionButton
        label={secondary ? "Upozori autora" : "Upozori"}
        variant="outline"
        confirmTitle="Upozori korisnika"
        confirmDescription="Korisnik dobija in-app upozorenje. Bez funkcionalnih posledica."
        onConfirm={async (reason) => { "use server"; await warnUser({ userId: reportedId, reason, reportId }); }}
      />
      {!alreadyBanned ? (
        <AdminActionButton
          label={secondary ? "Banuj autora" : "Banuj"}
          variant="destructive"
          confirmTitle="Banuj korisnika"
          confirmDescription="Korisnik gubi pristup. Eventi se otkazuju, bend ADMIN se promoviše. Reverzibilno."
          onConfirm={async (reason) => { "use server"; await banUser({ userId: reportedId, reason, reportId }); }}
        />
      ) : (
        <span className="text-xs text-muted-foreground">Korisnik je već banovan.</span>
      )}
    </>
  );
}
```

**Bitno:** "use server" inline koraci — server actions bind. Ako TS pukne na `async (reason) => { "use server"; await ... }` patterns (Next 15 zahteva da se "use server" funkcija definiše na top-level fajla, ne inline), refactor: za svaku akciju kreiraj client wrapper koji prima `reportId` i poziva odgovarajuću top-level server action. Onda `onConfirm={(reason) => warnUserAction(reportedId, reason, reportId)}`.

**Recommend (čistije):** umesto inline server actions u JSX-u, importuj direktno iz `actions/admin/*` (sve već imaju "use server" na top fajla). `onConfirm={(reason) => warnUser({ userId: reportedId, reason, reportId })}`. Reči "use server" inline ne trebaju.

**Refactor Step 3 inline:** ukloni `"use server"` iz svih `onConfirm` lambda-i; pozovi importovane funkcije direktno.

- [ ] **Step 4: `app/(admin)/admin/prijave/[id]/page.tsx`**

```tsx
import { ReportDetail } from "@/components/admin/report-detail";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ReportPage({ params }: PageProps) {
  const { id } = await params;
  return <ReportDetail reportId={id} />;
}
```

- [ ] **Step 5: Type-check + smoke**

Run: `pnpm --filter web type-check`
Smoke posle Task 18 (treba seed prijava).

- [ ] **Step 6: Commit**

```bash
git add apps/web/components/admin apps/web/app/\(admin\)/admin/prijave
git commit -m "feat(admin): report detail/drawer + action toolbar"
```

---

## Task 13: `/admin/korisnici` — user list

**Files:**
- Create: `apps/web/app/(admin)/admin/korisnici/page.tsx`
- Create: `apps/web/lib/admin-users.ts`

- [ ] **Step 1: `lib/admin-users.ts`**

```ts
import { db } from "@/lib/db";

export interface UserListFilters {
  filter?: "all" | "active" | "warned" | "banned";
  search?: string;
}

export async function listAdminUsers(filters: UserListFilters) {
  const where: Parameters<typeof db.user.findMany>[0]["where"] = {};
  switch (filters.filter) {
    case "banned":
      where.bannedAt = { not: null };
      break;
    case "warned":
      where.warningCount = { gt: 0 };
      where.bannedAt = null;
      break;
    case "active":
      where.bannedAt = null;
      break;
    default:
      break;
  }
  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { email: { contains: filters.search, mode: "insensitive" } },
    ];
  }
  return db.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      isAdmin: true,
      bannedAt: true,
      warningCount: true,
      createdAt: true,
      lastActiveAt: true,
      musicianProfile: { select: { city: true } },
    },
    orderBy: { lastActiveAt: "desc" },
    take: 100,
  });
}
```

- [ ] **Step 2: `app/(admin)/admin/korisnici/page.tsx`**

```tsx
import Link from "next/link";
import { listAdminUsers } from "@/lib/admin-users";

interface PageProps {
  searchParams: Promise<{ filter?: string; q?: string }>;
}

const FILTERS = [
  { value: "all", label: "Svi" },
  { value: "active", label: "Aktivni" },
  { value: "warned", label: "Sa upozorenjem" },
  { value: "banned", label: "Banovani" },
];

export default async function KorisniciPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const users = await listAdminUsers({
    filter: (sp.filter as "all" | "active" | "warned" | "banned" | undefined) ?? "all",
    search: sp.q,
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Korisnici</h1>
      <div className="flex gap-2 mb-4">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/admin/korisnici?filter=${f.value}`}
            className={`px-3 py-1 rounded-full text-sm border ${
              (sp.filter ?? "all") === f.value ? "bg-foreground text-background" : "bg-card"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      <div className="border rounded-lg bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="p-3">Ime</th>
              <th className="p-3">Email</th>
              <th className="p-3">Grad</th>
              <th className="p-3">Status</th>
              <th className="p-3">Kreiran</th>
              <th className="p-3">Aktivan</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="p-3">{u.name}</td>
                <td className="p-3 text-muted-foreground">{u.email}</td>
                <td className="p-3">{u.musicianProfile?.city ?? "—"}</td>
                <td className="p-3">
                  {u.bannedAt ? <span className="text-red-500">Banovan</span>
                    : u.warningCount > 0 ? <span className="text-yellow-500">⚠ {u.warningCount}</span>
                    : <span className="text-muted-foreground">—</span>}
                </td>
                <td className="p-3 text-xs">{u.createdAt.toLocaleDateString("sr-Latn")}</td>
                <td className="p-3 text-xs">{u.lastActiveAt.toLocaleDateString("sr-Latn")}</td>
                <td className="p-3">
                  <Link href={`/admin/korisnici/${u.id}`} className="text-xs underline">Detalji</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Type-check + smoke**

Run: `pnpm --filter web type-check`
`pnpm dev` → `/admin/korisnici` prikazuje sve seed user-e.

- [ ] **Step 4: Commit**

```bash
git add apps/web/lib/admin-users.ts apps/web/app/\(admin\)/admin/korisnici/page.tsx
git commit -m "feat(admin): /admin/korisnici user list sa filterima"
```

---

## Task 14: `/admin/korisnici/[id]` — user detail sa tabovima

**Files:**
- Create: `apps/web/app/(admin)/admin/korisnici/[id]/page.tsx`
- Create: `apps/web/components/admin/user-tabs.tsx`
- Create: `apps/web/components/admin/user-action-toolbar.tsx`

- [ ] **Step 1: `components/admin/user-action-toolbar.tsx`**

```tsx
import { warnUser, banUser, unbanUser } from "@/actions/admin/users";
import { AdminActionButton } from "./admin-action-button";

export function UserActionToolbar({
  userId,
  isBanned,
}: {
  userId: string;
  isBanned: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <AdminActionButton
        label="Upozori"
        variant="outline"
        confirmTitle="Upozori korisnika"
        confirmDescription="Korisnik dobija in-app upozorenje."
        onConfirm={(reason) => warnUser({ userId, reason })}
      />
      {isBanned ? (
        <AdminActionButton
          label="Skini ban"
          variant="default"
          requireReason={false}
          confirmTitle="Skini ban"
          confirmDescription="Korisnik može ponovo da se uloguje."
          onConfirm={() => unbanUser({ userId })}
        />
      ) : (
        <AdminActionButton
          label="Banuj"
          variant="destructive"
          confirmTitle="Banuj korisnika"
          confirmDescription="Korisnik gubi pristup. Bandovi/eventi cascadiraju."
          onConfirm={(reason) => banUser({ userId, reason })}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 2: `components/admin/user-tabs.tsx`**

```tsx
import { db } from "@/lib/db";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserActionToolbar } from "./user-action-toolbar";

export async function UserTabs({ userId }: { userId: string }) {
  const [user, reportsAgainst, reportsBy, hiddenMedia, hiddenReviews, cancelledEvents, audit] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { id: true, bannedAt: true } }),
    db.report.findMany({ where: { reportedId: userId }, orderBy: { createdAt: "desc" }, take: 30, include: { reporter: { select: { name: true } } } }),
    db.report.findMany({ where: { reporterId: userId }, orderBy: { createdAt: "desc" }, take: 30, include: { reported: { select: { name: true } } } }),
    db.media.findMany({ where: { userId, hiddenAt: { not: null } }, orderBy: { hiddenAt: "desc" } }),
    db.review.findMany({ where: { OR: [{ reviewerId: userId }, { reviewedId: userId }], hiddenAt: { not: null } }, orderBy: { hiddenAt: "desc" } }),
    db.event.findMany({ where: { creatorId: userId, cancelledAt: { not: null } }, orderBy: { cancelledAt: "desc" } }),
    db.adminAction.findMany({ where: { OR: [{ targetType: "user", targetId: userId }, { actorId: userId }] }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);

  if (!user) return null;

  return (
    <Tabs defaultValue="actions" className="mt-4">
      <TabsList>
        <TabsTrigger value="actions">Akcije</TabsTrigger>
        <TabsTrigger value="reportsAgainst">Reports protiv ({reportsAgainst.length})</TabsTrigger>
        <TabsTrigger value="reportsBy">Podneo ({reportsBy.length})</TabsTrigger>
        <TabsTrigger value="hidden">Sakriven sadržaj ({hiddenMedia.length + hiddenReviews.length + cancelledEvents.length})</TabsTrigger>
        <TabsTrigger value="audit">Audit ({audit.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="actions">
        <UserActionToolbar userId={userId} isBanned={!!user.bannedAt} />
      </TabsContent>
      <TabsContent value="reportsAgainst">
        <ul className="space-y-2 text-sm">
          {reportsAgainst.map((r) => (
            <li key={r.id} className="border rounded p-3">
              <p><strong>{r.reason}</strong> — {r.status} — {r.reporter.name}</p>
              <p className="text-xs text-muted-foreground">{r.createdAt.toLocaleString("sr-Latn")}</p>
              {r.details ? <p className="mt-1">{r.details}</p> : null}
            </li>
          ))}
        </ul>
      </TabsContent>
      <TabsContent value="reportsBy">
        <ul className="space-y-2 text-sm">
          {reportsBy.map((r) => (
            <li key={r.id} className="border rounded p-3">
              <p><strong>{r.reason}</strong> — {r.status} — protiv: {r.reported.name}</p>
              <p className="text-xs text-muted-foreground">{r.createdAt.toLocaleString("sr-Latn")}</p>
            </li>
          ))}
        </ul>
      </TabsContent>
      <TabsContent value="hidden">
        <div className="space-y-3 text-sm">
          {hiddenMedia.length > 0 && (
            <div><h3 className="font-semibold">Media:</h3>
              <ul>{hiddenMedia.map((m) => (
                <li key={m.id}>#{m.id} — {m.hiddenReason}</li>
              ))}</ul>
            </div>
          )}
          {hiddenReviews.length > 0 && (
            <div><h3 className="font-semibold">Recenzije:</h3>
              <ul>{hiddenReviews.map((r) => (
                <li key={r.id}>#{r.id} — {r.hiddenReason}</li>
              ))}</ul>
            </div>
          )}
          {cancelledEvents.length > 0 && (
            <div><h3 className="font-semibold">Otkazani eventi:</h3>
              <ul>{cancelledEvents.map((e) => (
                <li key={e.id}>{e.title} — {e.cancelledReason}</li>
              ))}</ul>
            </div>
          )}
          {hiddenMedia.length + hiddenReviews.length + cancelledEvents.length === 0 && (
            <p className="text-muted-foreground">Nema sakrivenog sadržaja.</p>
          )}
        </div>
      </TabsContent>
      <TabsContent value="audit">
        <ul className="space-y-1 text-xs font-mono">
          {audit.map((a) => (
            <li key={a.id}>
              {a.createdAt.toLocaleString("sr-Latn")} — {a.action} — {a.targetType}#{a.targetId.slice(0, 8)} — {a.reason ?? ""}
            </li>
          ))}
        </ul>
      </TabsContent>
    </Tabs>
  );
}
```

- [ ] **Step 3: `app/(admin)/admin/korisnici/[id]/page.tsx`**

```tsx
import Image from "next/image";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { UserTabs } from "@/components/admin/user-tabs";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function UserDetailPage({ params }: PageProps) {
  const { id } = await params;
  const user = await db.user.findUnique({
    where: { id },
    include: { musicianProfile: true },
  });
  if (!user) notFound();

  return (
    <div>
      <div className="flex items-start gap-4 mb-6">
        {user.image ? (
          <Image src={user.image} alt="" width={64} height={64} className="rounded-full" />
        ) : null}
        <div>
          <h1 className="text-2xl font-semibold">{user.name}</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
          <p className="text-xs">{user.musicianProfile?.city} · {user.musicianProfile?.bio?.slice(0, 100)}…</p>
          {user.bannedAt ? <p className="text-red-500 text-sm mt-1">Banovan: {user.bannedReason}</p> : null}
          {user.warningCount > 0 ? <p className="text-yellow-500 text-sm mt-1">Upozorenja: {user.warningCount}</p> : null}
        </div>
      </div>
      <UserTabs userId={user.id} />
    </div>
  );
}
```

- [ ] **Step 4: Type-check + smoke**

Run: `pnpm --filter web type-check`
`pnpm dev` → `/admin/korisnici` → klik bilo kog usera → otvara detail sa tabovima.

- [ ] **Step 5: Commit**

```bash
git add apps/web/components/admin apps/web/app/\(admin\)/admin/korisnici/\[id\]
git commit -m "feat(admin): user detail stranica sa tabovima i action toolbar"
```

---

## Task 15: `/admin/audit` — audit log

**Files:**
- Create: `apps/web/app/(admin)/admin/audit/page.tsx`

- [ ] **Step 1: Stranica**

```tsx
import Link from "next/link";
import { db } from "@/lib/db";
import type { AdminActionType } from "@prisma/client";

interface PageProps {
  searchParams: Promise<{ action?: string; targetType?: string }>;
}

export default async function AuditPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const entries = await db.adminAction.findMany({
    where: {
      action: sp.action as AdminActionType | undefined,
      targetType: sp.targetType,
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { actor: { select: { name: true } } },
  });
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Audit log</h1>
      <div className="border rounded-lg bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b text-xs text-muted-foreground">
            <tr>
              <th className="p-3 text-left">Vreme</th>
              <th className="p-3 text-left">Admin</th>
              <th className="p-3 text-left">Akcija</th>
              <th className="p-3 text-left">Target</th>
              <th className="p-3 text-left">Razlog</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="border-b last:border-0">
                <td className="p-3 text-xs">{e.createdAt.toLocaleString("sr-Latn")}</td>
                <td className="p-3">{e.actor.name}</td>
                <td className="p-3 font-mono text-xs">{e.action}</td>
                <td className="p-3 text-xs">
                  {e.targetType === "user" ? (
                    <Link href={`/admin/korisnici/${e.targetId}`} className="underline">
                      user#{e.targetId.slice(0, 8)}
                    </Link>
                  ) : e.targetType === "report" ? (
                    <Link href={`/admin/prijave/${e.targetId}`} className="underline">
                      report#{e.targetId.slice(0, 8)}
                    </Link>
                  ) : (
                    `${e.targetType}#${e.targetId.slice(0, 8)}`
                  )}
                </td>
                <td className="p-3 text-xs">{e.reason ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check + commit**

Run: `pnpm --filter web type-check`

```bash
git add apps/web/app/\(admin\)/admin/audit
git commit -m "feat(admin): audit log stranica"
```

---

## Task 16: Refactor ReportButton + dodaj na MediaCard/ReviewCard/EventCard

**Files:**
- Modify: `apps/web/components/profile/report-button.tsx`
- Modify: `apps/web/actions/reports.ts` (već prošireno u Task 2)
- Modify: gde god se koristi `MediaCard`, `ReviewCard`, `EventCard` (ili ekvivalentne komponente)

- [ ] **Step 1: Generalize ReportButton**

Otvori `apps/web/components/profile/report-button.tsx`. Promeni props:

```tsx
type Target =
  | { type: "USER"; userId: string }
  | { type: "MEDIA"; mediaId: string; ownerId: string }
  | { type: "REVIEW"; reviewId: string; ownerId: string }
  | { type: "EVENT"; eventId: string; ownerId: string };

interface ReportButtonProps {
  target: Target;
  triggerLabel?: string;
  triggerVariant?: "icon" | "menu-item";
}

export function ReportButton({ target, triggerLabel, triggerVariant = "icon" }: ReportButtonProps) {
  // ...same state...
  function handleSubmit() {
    if (!reason) { /* ... */ }
    startTransition(async () => {
      try {
        await createReport({
          reportedId:
            target.type === "USER" ? target.userId : target.ownerId,
          targetType: target.type,
          targetId:
            target.type === "USER" ? target.userId
              : target.type === "MEDIA" ? target.mediaId
              : target.type === "REVIEW" ? target.reviewId
              : target.eventId,
          reason,
          details: details || undefined,
        });
        // ... toast/close
      } catch (e) { /* ... */ }
    });
  }

  // ... DialogTrigger varijabilan po triggerVariant
  // DialogTitle: "Prijavi {korisnika|sadržaj|recenziju|događaj}"
}
```

- [ ] **Step 2: Update postojeći import na profilu**

`app/(app)/profil/[id]/page.tsx` linija ~183: zameni
`<ReportButton reportedId={user.id} />` sa `<ReportButton target={{ type: "USER", userId: user.id }} />`.

- [ ] **Step 3: Pronađi MediaCard / Review / Event komponente**

```bash
grep -rn 'MediaCard\|MediaGrid\|MediaItem' apps/web/components apps/web/app | head -20
grep -rn 'ReviewCard\|ReviewItem' apps/web/components apps/web/app | head -20
grep -rn 'EventCard\|EventListItem' apps/web/components apps/web/app | head -20
```

- [ ] **Step 4: Dodaj dropdown menu sa "Prijavi" u svaku karticu**

Za svaku (Media / Review / Event) karticu, ako je viewer logged in i nije owner, dodaj `DropdownMenu` sa `MoreHorizontal` triggerom u top-right. Dropdown sadrži `<ReportButton triggerVariant="menu-item" target={...} />` rendered as DropdownMenuItem.

(Tačan import komponenata zavisi od shadcn/ui; pattern već postoji u app-u — proveri primer u `more-sheet.tsx` ili sl.)

- [ ] **Step 5: Type-check + smoke**

Run: `pnpm --filter web type-check`
`pnpm dev` → otvori tuđi profil → klik tri tačkice na slici → "Prijavi" → submit. U Prisma studio proveri `report` tabelu — novi red sa `target_type=MEDIA`.

- [ ] **Step 6: Commit**

```bash
git add apps/web/components apps/web/app
git commit -m "feat(report): polymorphic ReportButton + Prijavi dugmad na media/review/event"
```

---

## Task 17: Email templati za ban/unban + slanje

**Files:**
- Create: `apps/web/emails/account-banned.tsx`
- Create: `apps/web/emails/account-unbanned.tsx`
- Create: `apps/web/lib/admin-emails.ts`
- Modify: `apps/web/actions/admin/users.ts` (poziv email helper-a)

- [ ] **Step 1: Pogledaj postojeći Resend pattern**

```bash
ls apps/web/emails/
grep -rn 'resend\|Resend' apps/web/lib | head -10
```

Pronađi postojeću email helper funkciju (npr. `lib/email.ts` ili sl.). Replikuj pattern.

- [ ] **Step 2: `emails/account-banned.tsx`**

```tsx
interface Props { name: string; reason: string; supportEmail: string; }

export function AccountBannedEmail({ name, reason, supportEmail }: Props) {
  return (
    <div style={{ fontFamily: "sans-serif", padding: 24 }}>
      <h1>Tvoj BandMatch nalog je banovan</h1>
      <p>Zdravo {name},</p>
      <p>Tvoj nalog je suspendovan od strane administracije. Razlog:</p>
      <blockquote style={{ borderLeft: "3px solid #888", paddingLeft: 12, color: "#444" }}>
        {reason}
      </blockquote>
      <p>Ako misliš da je greška, odgovori na ovaj email ili piši na <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.</p>
      <p>— BandMatch tim</p>
    </div>
  );
}
```

- [ ] **Step 3: `emails/account-unbanned.tsx`**

```tsx
interface Props { name: string; }

export function AccountUnbannedEmail({ name }: Props) {
  return (
    <div style={{ fontFamily: "sans-serif", padding: 24 }}>
      <h1>Tvoj BandMatch nalog je vraćen</h1>
      <p>Zdravo {name},</p>
      <p>Možeš se ponovo prijaviti i nastaviti gde si stao.</p>
      <p>— BandMatch tim</p>
    </div>
  );
}
```

- [ ] **Step 4: `lib/admin-emails.ts`**

```ts
import { Resend } from "resend";
import { db } from "@/lib/db";
import { AccountBannedEmail } from "@/emails/account-banned";
import { AccountUnbannedEmail } from "@/emails/account-unbanned";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.FROM_ADDRESS ?? "onboarding@resend.dev";
const SUPPORT = process.env.SUPPORT_EMAIL ?? "support@bandmatch.app";

export async function sendBannedEmail(userId: string, reason: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, name: true } });
  if (!user) return;
  await resend.emails.send({
    from: FROM,
    to: user.email,
    subject: "Tvoj BandMatch nalog je banovan",
    react: AccountBannedEmail({ name: user.name, reason, supportEmail: SUPPORT }),
  });
}

export async function sendUnbannedEmail(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true, name: true } });
  if (!user) return;
  await resend.emails.send({
    from: FROM,
    to: user.email,
    subject: "Tvoj BandMatch nalog je vraćen",
    react: AccountUnbannedEmail({ name: user.name }),
  });
}
```

- [ ] **Step 5: Hook u banUser / unbanUser**

Otvori `apps/web/actions/admin/users.ts`. Posle `db.$transaction(...)` u `banUser`:

```ts
import { sendBannedEmail, sendUnbannedEmail } from "@/lib/admin-emails";
// ...
// na kraj banUser, posle revalidate:
sendBannedEmail(input.userId, reason).catch((e) => console.error("[ban-email]", e));
```

(Fire-and-forget. Ban je već commit-ovan; ako email padne, log i nastavi.)

Isto u `unbanUser`:
```ts
sendUnbannedEmail(input.userId).catch((e) => console.error("[unban-email]", e));
```

- [ ] **Step 6: Type-check + smoke**

Run: `pnpm --filter web type-check`
`pnpm dev`. Banuj demo3 preko `/admin/korisnici/<id>`. U Resend dashboard-u (ako imaš pristup) ili u dev console-u proveri da je email poslat. Pošto je `FROM=onboarding@resend.dev` u dev-u, samo verifikovani recepijenti dobijaju mail — Resend će log-ovati pokušaj.

- [ ] **Step 7: Commit**

```bash
git add apps/web/emails/account-banned.tsx apps/web/emails/account-unbanned.tsx apps/web/lib/admin-emails.ts apps/web/actions/admin/users.ts
git commit -m "feat(email): ban/unban templati + slanje iz admin akcija"
```

---

## Task 18: Owner-side hidden content UI

**Files:**
- Modify: render mesta gde owner vidi svoj content (profil, dashboard)
- Konkretno: `apps/web/components/profile/media-grid.tsx` (ili ekvivalent), `review-list.tsx`, event detail stranica

- [ ] **Step 1: Pronađi gde se renderuju user-ova media na profilu**

```bash
grep -rn 'media\.findMany\|user.media\|MediaGrid\|MediaList' apps/web/components apps/web/app | head -15
```

- [ ] **Step 2: Filter logika — za owner show, za druge sakrij**

Za svaku query lokaciju (`getPublicProfile`, profile media fetch, dashboard media):

```ts
// where clause:
hiddenAt: viewerId === ownerId ? undefined : null
```

Ako fetch helper ne zna ko je viewer, prosledi flag kao parametar.

- [ ] **Step 3: Render badge ako je hidden**

U `MediaCard` (ili ekvivalentnoj komponenti):

```tsx
{media.hiddenAt ? (
  <div className="absolute top-2 left-2 bg-red-500/90 text-white text-xs px-2 py-1 rounded">
    Sakriveno: {media.hiddenReason}
  </div>
) : null}
```

Isti pattern za review/event.

- [ ] **Step 4: Type-check + smoke**

Run: `pnpm --filter web type-check`

Smoke: postavi `hidden_at` na jednu media od demo1 preko Prisma studio, otvori demo1 profil **kao demo1** → vidiš badge. Otvori isti profil **kao demo2** → media nije tu. Vrati `hidden_at = NULL`.

- [ ] **Step 5: Commit**

```bash
git add apps/web/components apps/web/lib apps/web/actions
git commit -m "feat(profile): owner-side badge za sakriven sadržaj"
```

---

## Task 19: Demo seed prijava

**Files:**
- Modify: `apps/web/prisma/seed.ts`

- [ ] **Step 1: Dodaj seed prijava**

Otvori `apps/web/prisma/seed.ts`. Posle seed-a usera/eventa/itd., dodaj blok:

```ts
// === REPORTS ===
// Briši stare reports samo ako idempotency seed-a (proveri postojeći pattern)
await db.report.deleteMany({});

const reporter1 = demoMusicians[0]; // demo1 = Milica
const reported1 = demoMusicians[2]; // demo3
const reported2 = demoMusicians[3]; // demo4

const sampleMedia = await db.media.findFirst({ where: { userId: reported1.id, type: "IMAGE" } });
const sampleReview = await db.review.findFirst({ where: { reviewedId: reported2.id } });
const sampleEvent = await db.event.findFirst({ where: { creatorId: reported2.id } });

const reportsData: Array<Parameters<typeof db.report.create>[0]["data"]> = [
  {
    reporterId: reporter1.id,
    reportedId: reported1.id,
    targetType: "USER",
    targetId: reported1.id,
    reason: "SPAM",
    details: "Šalje mi DMs već 3 dana, blokirala sam ga ali javi se sa novih naloga.",
    status: "PENDING",
  },
  {
    reporterId: reporter1.id,
    reportedId: reported2.id,
    targetType: "USER",
    targetId: reported2.id,
    reason: "FAKE_PROFILE",
    details: "Pretvara se da svira više instrumenata; rekao mi je drugu priču na sastanku.",
    status: "PENDING",
  },
];

if (sampleMedia) {
  reportsData.push({
    reporterId: reporter1.id,
    reportedId: reported1.id,
    targetType: "MEDIA",
    targetId: sampleMedia.id,
    reason: "INAPPROPRIATE_CONTENT",
    details: "Slika ima neumesan tekst u pozadini.",
    status: "PENDING",
  });
}

if (sampleReview) {
  reportsData.push({
    reporterId: reporter1.id,
    reportedId: reported2.id,
    targetType: "REVIEW",
    targetId: sampleReview.id,
    reason: "OTHER",
    details: "Lažna recenzija — nikada nismo zajedno svirali.",
    status: "PENDING",
  });
}

if (sampleEvent) {
  reportsData.push({
    reporterId: reporter1.id,
    reportedId: reported2.id,
    targetType: "EVENT",
    targetId: sampleEvent.id,
    reason: "SPAM",
    details: "Promotivni event bez stvarne svirke.",
    status: "PENDING",
  });
}

for (const data of reportsData) {
  await db.report.create({ data });
}

console.log(`✅ Seedovano ${reportsData.length} demo prijava`);
```

- [ ] **Step 2: Pokreni seed**

Run: `cd apps/web && pnpm seed`
Expected: bez grešaka, novi reports u DB.

- [ ] **Step 3: Smoke**

`pnpm dev` kao admin → `/admin/prijave` → vidiš 4-5 PENDING prijava različitih `targetType`-ova.

Klik prvu → drawer sa target preview-om i action toolbar-om → klik "Reši (bez akcije)" → red status promenjen u RESOLVED, reporter dobio in-app notif.

Klik drugu (USER) → klik "Banuj autora" → razlog "test" → potvrdi → user banovan, eventi cancelovani, bandovi cascadirani, report RESOLVED.

Vrati state-out (`UPDATE user SET banned_at = NULL ...` ili re-seed).

- [ ] **Step 4: Commit**

```bash
git add apps/web/prisma/seed.ts
git commit -m "feat(seed): demo prijave (USER/MEDIA/REVIEW/EVENT) za testiranje admin queue-a"
```

---

## Task 20: Dokumentacija — README sekcija ili handoff bilješka

**Files:**
- Modify: `apps/web/README.md` ili kreiraj `docs/admin-panel.md`

- [ ] **Step 1: Kratka dokumentacija**

Dodaj sekciju "Admin panel":

```md
## Admin panel (Faza 1 — moderacija)

- Pristupa se preko `/admin`. Vidljivo samo userima kojima je `is_admin = true`.
- Bootstrap admina: postavi `ADMIN_EMAILS=email1@x.com,email2@y.com` u `.env`. Pri sledećem login-u, ti useri se promovišu.
- Rute:
  - `/admin` — pregled (stat kartice)
  - `/admin/prijave` — queue prijava (filter: status, target type, reason)
  - `/admin/korisnici` — user list (filter: aktivan/sa upozorenjem/banovan)
  - `/admin/audit` — audit log
- Akcije: `warn`, `ban` (cascade na bandove/eventove/invites), `hide` (media/review), `cancel` (event), `resolve/dismiss/markReviewed` (report).
- Email-ovi: ban/unban šalju kroz Resend.
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/README.md  # ili docs/admin-panel.md
git commit -m "docs(admin): osnovna README sekcija o admin panelu"
```

---

## Final smoke run

Nakon Task 20:

- [ ] `pnpm --filter web type-check` → PASS
- [ ] `pnpm dev`, login `demo1@bandmatch.test`
- [ ] `/admin` → 4 stat kartice sa stvarnim brojevima
- [ ] `/admin/prijave` → 4-5 PENDING reports → klik → drawer
- [ ] Akcija: warn → notif kreirana, audit log entry
- [ ] Akcija: ban → eventi cancelovani, bandovi cascadirani, email logovan
- [ ] `/admin/korisnici` → filter "Banovani" → vidi banovanog usera
- [ ] `/admin/korisnici/<banId>` → tab "Akcije" → "Skini ban" → uspeh
- [ ] `/admin/audit` → svaka akcija prisutna u feed-u
- [ ] Login kao non-admin user → `/admin` → 404, sidebar nema Admin stavku
- [ ] Banovan user pokušava login → redirektovan na `/banovan`

---

## Self-review notes

**Spec coverage check:**

| Spec sekcija | Tasks |
|---|---|
| 3 Schema | 1, 2 |
| 4.1 Bootstrap | 3 |
| 4.2 Banovan login | 3, 4 |
| 4.3 Route guard | 4 |
| 4.4 Helperi | 3, 8 |
| 4.5 Nav | 5 |
| 5 Rute | 5, 10–15 |
| 6.1 Server actions | 6, 7, 8 |
| 6.2 Cascade tx | 6 |
| 6.3 Unban | 6 |
| 6.4 Query filteri | 9 |
| 6.5 Owner-side UX | 18 |
| 6.6 Banovan login | 4 |
| 6.7 UI patterni | 12 |
| 7 Notifikacije | 6, 7, 8, 17 |
| 8 Prijavi dugmad | 16 |
| 9 Non-goals | (eksplicitno isključeno) |
| 10 Open questions | rešeno u Task 1, 2, 3 (cancelledAt na Eventu, NotificationType enum, requireAdmin notFound) |

**Type consistency check:** funkcije u Task 6 (`warnUser`, `banUser`, `unbanUser`) konzistentno kornoše signature `{ userId, reason, reportId? }`. Task 7 content actions koriste `{ mediaId/reviewId/eventId, reason, reportId? }`. Task 8 report actions koriste `{ reportId, note? }`. Task 12 `AdminActionButton` `onConfirm` prima `(reason: string) => Promise<unknown>` — kompatibilno sa svim gore navedenim wrapper-ima.

**Placeholder scan:** sve "TODO" reference su intencionalne (referenca na sledeće task-e); zamenjuju se u tom task-u. Nema "TBD" / "later" / "implement" gepova.
