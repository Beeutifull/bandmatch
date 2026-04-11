# Band System Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the broken "band as user type" system with a proper Band entity model where musicians create bands, invite members, and manage them independently.

**Architecture:** Three-phase approach: (1) Schema migration — new Band/BandMember/BandInvite models, remove old BandProfile/UserType (2) Cleanup — remove all old band references from existing code (3) Build — new band CRUD, invite system, UI pages, and updated search/matching.

**Tech Stack:** Prisma 7, Neon PostgreSQL, Next.js 15 App Router, Server Actions, shadcn/ui, lucide-react.

**Design spec:** `docs/superpowers/specs/2026-04-11-band-redesign-design.md`

---

## Phase 1: Database Migration

### Task 1: New Prisma Schema + Migration

**Files:**
- Modify: `apps/web/prisma/schema.prisma`

- [ ] **Step 1: Update schema**

Read the existing schema. Make these changes:

**A) Remove old band models and UserType:**
- Delete `enum UserType { MUSICIAN BAND }`
- Remove `type UserType?` from User model
- Remove `bandProfile BandProfile?` from User model
- Delete entire `model BandProfile` and its `@@map("band_profile")`
- Delete `model BandGenre` (the old one referencing BandProfile)
- Delete `model BandInstrumentNeed` (the old one referencing BandProfile)

**B) Add new models to User:**
```prisma
  bandsCreated    Band[]       @relation("bandCreator")
  bandMemberships BandMember[]
  invitesReceived BandInvite[] @relation("invitesReceived")
  invitesSent     BandInvite[] @relation("invitesSent")
```

**C) Add to Instrument model:**
```prisma
  bandMembers BandMember[]
```

**D) Add to NotificationType enum:**
```prisma
  BAND_INVITE
  BAND_ACCEPTED
```

**E) Add new Band model:**
```prisma
model Band {
  id              String   @id @default(cuid())
  name            String
  bio             String   @db.Text
  city            String
  latitude        Float?
  longitude       Float?
  foundedYear     Int?     @map("founded_year")
  rehearsalFreq   String?  @map("rehearsal_freq")
  hasGigs         Boolean  @default(false) @map("has_gigs")
  repertoireDesc  String?  @map("repertoire_desc") @db.Text
  phone           String?
  websiteUrl      String?  @map("website_url")
  instagramHandle String?  @map("instagram_handle")
  youtubeUrl      String?  @map("youtube_url")
  createdById     String   @map("created_by_id")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  createdBy       User                @relation("bandCreator", fields: [createdById], references: [id])
  members         BandMember[]
  genres          BandGenre[]
  instrumentNeeds BandInstrumentNeed[]
  invites         BandInvite[]

  @@map("band")
}

model BandMember {
  bandId       String   @map("band_id")
  userId       String   @map("user_id")
  role         BandRole @default(MEMBER)
  instrumentId String?  @map("instrument_id")
  joinedAt     DateTime @default(now()) @map("joined_at")

  band       Band        @relation(fields: [bandId], references: [id], onDelete: Cascade)
  user       User        @relation(fields: [userId], references: [id])
  instrument Instrument? @relation(fields: [instrumentId], references: [id])

  @@id([bandId, userId])
  @@map("band_member")
}

enum BandRole {
  ADMIN
  MEMBER
}

model BandInvite {
  id            String       @id @default(cuid())
  bandId        String       @map("band_id")
  invitedUserId String       @map("invited_user_id")
  invitedById   String       @map("invited_by_id")
  status        InviteStatus @default(PENDING)
  createdAt     DateTime     @default(now()) @map("created_at")
  respondedAt   DateTime?    @map("responded_at")

  band        Band @relation(fields: [bandId], references: [id], onDelete: Cascade)
  invitedUser User @relation("invitesReceived", fields: [invitedUserId], references: [id])
  invitedBy   User @relation("invitesSent", fields: [invitedById], references: [id])

  @@map("band_invite")
}

enum InviteStatus {
  PENDING
  ACCEPTED
  DECLINED
}
```

**F) Recreate BandGenre and BandInstrumentNeed referencing Band (not BandProfile):**
```prisma
model BandGenre {
  bandId  String @map("band_id")
  genreId String @map("genre_id")

  band  Band  @relation(fields: [bandId], references: [id], onDelete: Cascade)
  genre Genre @relation(fields: [genreId], references: [id])

  @@id([bandId, genreId])
  @@map("band_genre")
}

model BandInstrumentNeed {
  id           String  @id @default(cuid())
  bandId       String  @map("band_id")
  instrumentId String  @map("instrument_id")
  description  String?
  urgency      Urgency @default(NORMAL)

  band       Band       @relation(fields: [bandId], references: [id], onDelete: Cascade)
  instrument Instrument @relation(fields: [instrumentId], references: [id])

  @@unique([bandId, instrumentId])
  @@map("band_instrument_need")
}
```

**G) Update Genre model** — its `bands` relation now points to the new BandGenre.

- [ ] **Step 2: Run migration**

```bash
cd ~/bandmatch/apps/web
npx prisma migrate dev --name band-redesign
```

This will drop old tables and create new ones. All existing band data will be lost (expected — we'll re-seed).

- [ ] **Step 3: Generate client**

```bash
npx prisma generate
```

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: migrate schema to independent Band model with members and invites"
```

---

## Phase 2: Cleanup Old Band References

### Task 2: Auth & Type Cleanup

**Files:**
- Modify: `apps/web/lib/auth.ts`
- Modify: `apps/web/types/next-auth.d.ts`
- Modify: `apps/web/lib/validators.ts`
- Modify: `apps/web/actions/auth.ts`
- Modify: `apps/web/app/(auth)/registracija/page.tsx`

- [ ] **Step 1: Clean auth.ts**

Read `lib/auth.ts`. In the JWT callback, remove the `type` query and `userType` assignment:
- Remove `select: { id: true, type: true }` → change to `select: { id: true }`
- Remove `token.userType = dbUser.type`
- In session callback, remove `session.user.userType = token.userType`

- [ ] **Step 2: Clean next-auth.d.ts**

Remove `userType: string | null` from both Session and JWT interfaces.

- [ ] **Step 3: Clean validators.ts**

- Remove `type: z.enum(["MUSICIAN", "BAND"])` from registerSchema
- Delete entire `bandProfileSchema` export
- Remove `type` field from searchSchema
- Add new `bandSchema` for band creation:

```typescript
export const bandSchema = z.object({
  name: z.string().min(2, "Ime benda mora imati bar 2 karaktera"),
  bio: z.string().min(10, "Bio mora imati bar 10 karaktera").max(2000),
  city: z.string().min(2, "Unesite grad"),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  foundedYear: z.number().min(1950).max(new Date().getFullYear()).optional(),
  rehearsalFreq: z.string().optional(),
  hasGigs: z.boolean(),
  repertoireDesc: z.string().max(2000).optional(),
  phone: z.string().optional(),
  websiteUrl: z.preprocess((v) => (typeof v === "string" && v.startsWith("http") ? v : undefined), z.string().url().optional()),
  instagramHandle: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  youtubeUrl: z.preprocess((v) => (typeof v === "string" && v.startsWith("http") ? v : undefined), z.string().url().optional()),
  genreIds: z.array(z.string()).min(1, "Izaberite bar jedan žanr"),
  instrumentNeeds: z.array(z.object({
    instrumentId: z.string(),
    description: z.string().optional(),
    urgency: z.enum(["LOW", "NORMAL", "HIGH"]),
  })),
});
```

- [ ] **Step 4: Clean actions/auth.ts**

Remove `type` from register function:
- Remove `type: formData.get("type")` from raw object
- Remove `type` from safeParse result usage
- Remove `type: result.data.type as "MUSICIAN" | "BAND"` from db.user.create

- [ ] **Step 5: Clean registracija page**

Remove Muzičar/Bend toggle:
- Remove `userType` state
- Remove `formData.set("type", userType)`
- Remove the toggle button group
- Remove conditional label (always "Ime i prezime")
- Label stays "Ime i prezime" since all users are musicians now

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: remove UserType system, all users are musicians"
```

---

### Task 3: Clean Profile & Dashboard References

**Files:**
- Modify: `apps/web/actions/profile.ts`
- Modify: `apps/web/app/(app)/profil/izmeni/page.tsx`
- Modify: `apps/web/app/(app)/profil/[id]/page.tsx`
- Modify: `apps/web/app/(app)/dashboard/page.tsx`
- Modify: `apps/web/app/(app)/sacuvano/page.tsx`
- Delete: `apps/web/components/profile/band-form.tsx`

- [ ] **Step 1: Clean actions/profile.ts**

- Delete entire `upsertBandProfile` function
- In `getMyProfile`: remove `bandProfile` include
- In `getPublicProfile`: remove `bandProfile` include
- Remove `bandProfileSchema` import

- [ ] **Step 2: Clean profil/izmeni page**

- Remove BandForm import
- Remove `userType` conditional
- Always render MusicianForm
- Remove `profile?.type` reference

- [ ] **Step 3: Clean profil/[id] page**

- Remove all `bandProfile` / `bp` references
- Remove "O bendu" conditional (always "O meni")
- Remove "Tražimo" section (band instrument needs)
- Remove `isMusician` conditional — profile is always musician
- Simplify: `const profile = user.musicianProfile; if (!profile) notFound();`

- [ ] **Step 4: Clean dashboard**

- Remove `getMatchesForBand` import
- Remove `user.bandProfile` references
- Remove `bandProfile` from user query includes
- Remove conditional `getMatchesForBand` call
- Always use `getMatchesForMusician`
- Remove `bandProfile.city` fallbacks
- Remove `bandProfile` includes from city query

- [ ] **Step 5: Clean sacuvano page**

- Remove `bandProfile` references
- Remove `isMusician` conditional — always musician
- Simplify profile display

- [ ] **Step 6: Delete band-form.tsx**

```bash
rm apps/web/components/profile/band-form.tsx
```

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: remove old band references from profiles and dashboard"
```

---

### Task 4: Clean Search & Matching

**Files:**
- Modify: `apps/web/actions/search.ts`
- Modify: `apps/web/lib/matching.ts`
- Modify: `apps/web/app/(app)/pretraga/page.tsx`
- Modify: `apps/web/components/search/search-tabs.tsx`
- Modify: `apps/web/components/search/results-grid.tsx`
- Delete: `apps/web/components/profile/band-card.tsx`
- Modify: `apps/web/app/page.tsx`

- [ ] **Step 1: Rewrite search.ts**

- Delete entire `searchBands` function (will be recreated in Task 7)
- Keep `searchMusicians` and `haversine` unchanged

- [ ] **Step 2: Rewrite matching.ts**

- Delete `getMatchesForBand` function (will be recreated in Task 7)
- Update `getMatchesForMusician` to query `Band` model instead of `bandProfile`:
  - Change `db.bandProfile.findMany` → `db.band.findMany`
  - Update includes: `genres`, `instrumentNeeds`, `members` (to get member instruments)
  - Keep scoring algorithm the same
  - Return `bandId` instead of `userId` in results (or add `bandId` field to MatchScore)

- [ ] **Step 3: Update search-tabs.tsx**

For now, keep the Bendovi tab but make it show "Uskoro" placeholder. We'll wire it up in Task 7.

- [ ] **Step 4: Update results-grid.tsx**

- Remove BandCard import
- For band results, show a simple placeholder for now

- [ ] **Step 5: Update pretraga page**

- Remove `searchBands` import and call
- Pass null for bandResults for now

- [ ] **Step 6: Update landing page (app/page.tsx)**

- Change `db.bandProfile.count()` → `db.band.count()`

- [ ] **Step 7: Delete old band-card.tsx**

```bash
rm apps/web/components/profile/band-card.tsx
```

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "feat: clean search and matching from old band system"
```

---

### Task 5: Update Seed Data

**Files:**
- Modify: `apps/web/prisma/seed.ts`

- [ ] **Step 1: Remove old band seeding**

Delete the entire "Seeding demo profiles — Bands" section (demo16-demo25 users with type BAND and their bandProfile creates).

- [ ] **Step 2: Add new band seeding**

After musician seeding, add:

```typescript
console.log("Seeding demo bands...");
const allGenres = await prisma.genre.findMany();
const allInstruments = await prisma.instrument.findMany();
const genreMap = Object.fromEntries(allGenres.map(g => [g.slug, g.id]));
const instrumentMap = Object.fromEntries(allInstruments.map(i => [i.name, i.id]));

// Get some demo musicians to be band creators/members
const demoMusicians = await prisma.user.findMany({
  where: { email: { endsWith: "@bandmatch.test" } },
  take: 15,
});

const bands = [
  {
    name: "Stakleni Zid",
    bio: "Rock bend iz Beograda osnovan 2019. Sviramo alternativni rok sa elementima posta.",
    city: "Beograd", latitude: 44.787, longitude: 20.457,
    foundedYear: 2019, hasGigs: true,
    genreSlugs: ["rock", "alternativa"],
    needs: [{ instrument: "Vokal", urgency: "HIGH" as const }],
    creatorIdx: 0,
    memberIdxs: [1, 2],
    memberInstruments: ["Električna gitara", "Bubnjevi"],
  },
  {
    name: "Crni Oblak",
    bio: "Metal bend iz Niša. Teški rifovi, brzi tempovi, duboki tekstovi.",
    city: "Niš", latitude: 43.321, longitude: 21.896,
    foundedYear: 2020, hasGigs: true,
    genreSlugs: ["metal", "rock"],
    needs: [{ instrument: "Bas gitara", urgency: "NORMAL" as const }],
    creatorIdx: 3,
    memberIdxs: [4],
    memberInstruments: ["Električna gitara"],
  },
  {
    name: "Zvučni Talasi",
    bio: "Pop-rock iz Novog Sada. Melodični zvuk sa modernom produkcijom.",
    city: "Novi Sad", latitude: 45.267, longitude: 19.833,
    foundedYear: 2021, hasGigs: false,
    genreSlugs: ["pop", "rock"],
    needs: [{ instrument: "Klavir", urgency: "NORMAL" as const }, { instrument: "Vokal", urgency: "HIGH" as const }],
    creatorIdx: 5,
    memberIdxs: [6, 7],
    memberInstruments: ["Akustična gitara", "Bas gitara"],
  },
  {
    name: "Sumrak Kvintet",
    bio: "Jazz kvintet koji kombinuje tradicionalni jazz sa modernim zvukom.",
    city: "Beograd", latitude: 44.787, longitude: 20.457,
    foundedYear: 2018, hasGigs: true,
    genreSlugs: ["jazz", "funk"],
    needs: [{ instrument: "Truba", urgency: "LOW" as const }],
    creatorIdx: 8,
    memberIdxs: [9, 10],
    memberInstruments: ["Saksofon", "Klavir"],
  },
  {
    name: "Digitalni Puls",
    bio: "Elektronski projekat iz Beograda. Eksperimentalna elektronika sa live nastupima.",
    city: "Beograd", latitude: 44.787, longitude: 20.457,
    foundedYear: 2022, hasGigs: true,
    genreSlugs: ["elektronska", "alternativa"],
    needs: [{ instrument: "Vokal", urgency: "NORMAL" as const }],
    creatorIdx: 11,
    memberIdxs: [12],
    memberInstruments: ["Sintisajzer"],
  },
];

for (const b of bands) {
  if (!demoMusicians[b.creatorIdx]) continue;

  const band = await prisma.band.create({
    data: {
      name: b.name,
      bio: b.bio,
      city: b.city,
      latitude: b.latitude,
      longitude: b.longitude,
      foundedYear: b.foundedYear,
      hasGigs: b.hasGigs,
      createdById: demoMusicians[b.creatorIdx].id,
      genres: {
        create: b.genreSlugs.filter(s => genreMap[s]).map(s => ({ genreId: genreMap[s] })),
      },
      instrumentNeeds: {
        create: b.needs.filter(n => instrumentMap[n.instrument]).map(n => ({
          instrumentId: instrumentMap[n.instrument],
          urgency: n.urgency,
        })),
      },
      members: {
        create: [
          { userId: demoMusicians[b.creatorIdx].id, role: "ADMIN" },
          ...b.memberIdxs
            .filter(i => demoMusicians[i])
            .map((i, idx) => ({
              userId: demoMusicians[i].id,
              role: "MEMBER" as const,
              instrumentId: instrumentMap[b.memberInstruments[idx]] ?? null,
            })),
        ],
      },
    },
  });
  console.log(`  Created band: ${band.name}`);
}
```

- [ ] **Step 3: Remove old "type: BAND" from demo user creation**

Find any remaining user creates that set `type: "BAND"` and remove the type field entirely. Also remove the UserType import if present.

- [ ] **Step 4: Reset and re-seed database**

```bash
npx prisma migrate reset --force
```

This drops all data and re-runs migrations + seed.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: update seed with new Band model and members"
```

---

## Phase 3: Build New Band System

### Task 6: Band Server Actions

**Files:**
- Create: `apps/web/actions/band.ts`
- Create: `apps/web/actions/band-invite.ts`

- [ ] **Step 1: Create actions/band.ts**

```typescript
"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { bandSchema } from "@/lib/validators";
import { revalidatePath } from "next/cache";

export async function createBand(data: unknown) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const result = bandSchema.safeParse(data);
  if (!result.success) {
    return { error: result.error.issues.map(i => i.message).join(", ") };
  }

  const { genreIds, instrumentNeeds, ...bandData } = result.data;

  try {
    const band = await db.band.create({
      data: {
        ...bandData,
        createdById: session.user.id,
        genres: { create: genreIds.map(id => ({ genreId: id })) },
        instrumentNeeds: {
          create: instrumentNeeds.map(n => ({
            instrumentId: n.instrumentId,
            description: n.description,
            urgency: n.urgency,
          })),
        },
        members: {
          create: { userId: session.user.id, role: "ADMIN" },
        },
      },
    });

    revalidatePath("/bend");
    revalidatePath("/dashboard");
    return { success: true, bandId: band.id };
  } catch (error) {
    return { error: "Greška pri kreiranju benda" };
  }
}

export async function updateBand(bandId: string, data: unknown) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  // Verify admin
  const membership = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });
  if (!membership || membership.role !== "ADMIN") {
    return { error: "Samo admin može da menja bend" };
  }

  const result = bandSchema.safeParse(data);
  if (!result.success) {
    return { error: result.error.issues.map(i => i.message).join(", ") };
  }

  const { genreIds, instrumentNeeds, ...bandData } = result.data;

  try {
    await db.band.update({
      where: { id: bandId },
      data: {
        ...bandData,
        genres: { deleteMany: {}, create: genreIds.map(id => ({ genreId: id })) },
        instrumentNeeds: {
          deleteMany: {},
          create: instrumentNeeds.map(n => ({
            instrumentId: n.instrumentId,
            description: n.description,
            urgency: n.urgency,
          })),
        },
      },
    });

    revalidatePath(`/bend/${bandId}`);
    return { success: true };
  } catch (error) {
    return { error: "Greška pri ažuriranju benda" };
  }
}

export async function deleteBand(bandId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const membership = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });
  if (!membership || membership.role !== "ADMIN") {
    return { error: "Samo admin može da obriše bend" };
  }

  await db.band.delete({ where: { id: bandId } });
  revalidatePath("/bend");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function removeMember(bandId: string, userId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const membership = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });
  if (!membership || membership.role !== "ADMIN") {
    return { error: "Samo admin može da ukloni članove" };
  }

  if (userId === session.user.id) {
    return { error: "Ne možeš ukloniti sebe" };
  }

  await db.bandMember.delete({
    where: { bandId_userId: { bandId, userId } },
  });

  revalidatePath(`/bend/${bandId}`);
  return { success: true };
}

export async function leaveBand(bandId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const membership = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });
  if (!membership) return { error: "Nisi član ovog benda" };
  if (membership.role === "ADMIN") return { error: "Admin ne može da napusti bend. Obriši bend umesto toga." };

  await db.bandMember.delete({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });

  revalidatePath(`/bend/${bandId}`);
  revalidatePath("/bend");
  return { success: true };
}

export async function getBand(bandId: string) {
  return db.band.findUnique({
    where: { id: bandId },
    include: {
      genres: { include: { genre: true } },
      instrumentNeeds: { include: { instrument: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, image: true } },
          instrument: true,
        },
        orderBy: { joinedAt: "asc" },
      },
      createdBy: { select: { id: true, name: true } },
    },
  });
}

export async function getMyBands() {
  const session = await auth();
  if (!session?.user) return [];

  return db.band.findMany({
    where: { members: { some: { userId: session.user.id } } },
    include: {
      genres: { include: { genre: true } },
      members: { include: { user: { select: { id: true, name: true, image: true } } } },
      _count: { select: { members: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}
```

- [ ] **Step 2: Create actions/band-invite.ts**

```typescript
"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createNotification } from "./notifications";
import { revalidatePath } from "next/cache";

export async function sendBandInvite(bandId: string, invitedUserId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  // Verify sender is admin
  const membership = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });
  if (!membership || membership.role !== "ADMIN") {
    return { error: "Samo admin može da šalje pozivnice" };
  }

  // Check not already member
  const existing = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: invitedUserId } },
  });
  if (existing) return { error: "Korisnik je već član benda" };

  // Check not already invited (pending)
  const pendingInvite = await db.bandInvite.findFirst({
    where: { bandId, invitedUserId, status: "PENDING" },
  });
  if (pendingInvite) return { error: "Pozivnica je već poslata" };

  const band = await db.band.findUnique({ where: { id: bandId }, select: { name: true } });

  const invite = await db.bandInvite.create({
    data: { bandId, invitedUserId, invitedById: session.user.id },
  });

  // Send notification
  await createNotification(
    invitedUserId,
    "BAND_INVITE",
    `Pozivnica za bend ${band?.name}`,
    `${session.user.name} te poziva u bend ${band?.name}`,
    `/bend/pozivnice`
  );

  return { success: true };
}

export async function respondToInvite(inviteId: string, accept: boolean, instrumentId?: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const invite = await db.bandInvite.findUnique({
    where: { id: inviteId },
    include: { band: { select: { name: true } } },
  });

  if (!invite || invite.invitedUserId !== session.user.id) {
    return { error: "Pozivnica nije pronađena" };
  }
  if (invite.status !== "PENDING") {
    return { error: "Pozivnica je već obrađena" };
  }

  if (accept) {
    // Add as member
    await db.bandMember.create({
      data: {
        bandId: invite.bandId,
        userId: session.user.id,
        role: "MEMBER",
        instrumentId: instrumentId || null,
      },
    });

    // Notify admin
    await createNotification(
      invite.invitedById,
      "BAND_ACCEPTED",
      `${session.user.name} se pridružio bendu`,
      `${session.user.name} je prihvatio pozivnicu za ${invite.band.name}`,
      `/bend/${invite.bandId}`
    );
  }

  await db.bandInvite.update({
    where: { id: inviteId },
    data: { status: accept ? "ACCEPTED" : "DECLINED", respondedAt: new Date() },
  });

  revalidatePath("/bend/pozivnice");
  revalidatePath(`/bend/${invite.bandId}`);
  return { success: true };
}

export async function getPendingInvites() {
  const session = await auth();
  if (!session?.user) return [];

  return db.bandInvite.findMany({
    where: { invitedUserId: session.user.id, status: "PENDING" },
    include: {
      band: {
        include: {
          genres: { include: { genre: true } },
          members: { include: { user: { select: { id: true, name: true, image: true } } } },
        },
      },
      invitedBy: { select: { id: true, name: true, image: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAdminBands() {
  const session = await auth();
  if (!session?.user) return [];

  return db.band.findMany({
    where: { members: { some: { userId: session.user.id, role: "ADMIN" } } },
    select: { id: true, name: true },
  });
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add band and invite server actions"
```

---

### Task 7: New Band Search & Matching

**Files:**
- Modify: `apps/web/actions/search.ts`
- Modify: `apps/web/lib/matching.ts`

- [ ] **Step 1: Add searchBands to search.ts**

Add a new `searchBands` function that queries the `Band` model instead of `BandProfile`. Same filter pattern (genres, instrumentNeeds, city, query) but using `db.band.findMany`. Include members count and genres.

- [ ] **Step 2: Rebuild getMatchesForMusician**

Update to query `db.band.findMany` instead of `db.bandProfile.findMany`. Scoring stays the same. Return `bandId` alongside `userId` (the admin's userId for messaging).

- [ ] **Step 3: Add getMatchesForBand**

Recreate function querying from `db.band` perspective — find musicians that match the band's needs.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: rebuild search and matching for new Band model"
```

---

### Task 8: Band UI — Create & Profile Pages

**Files:**
- Create: `apps/web/components/band/band-form.tsx`
- Create: `apps/web/app/(app)/bend/page.tsx`
- Create: `apps/web/app/(app)/bend/novi/page.tsx`
- Create: `apps/web/app/(app)/bend/[id]/page.tsx`

- [ ] **Step 1: Create band-form.tsx**

Multi-step form (5 steps) similar to musician form:
1. Osnovne info (name, bio, city, foundedYear)
2. Žanrovi (multi-select badges)
3. Šta tražimo (instrument needs with urgency)
4. Detalji (rehearsalFreq, hasGigs, repertoireDesc)
5. Linkovi (website, instagram, youtube, phone)

Uses `createBand` or `updateBand` action. Same styling as musician form (progress bar, step icons, ChevronLeft/Right buttons).

- [ ] **Step 2: Create /bend page (my bands list)**

Shows list of bands where user is member/admin. Each card shows: band name, city, genres, member count, role badge (Admin/Član). "Kreiraj bend" CTA button.

- [ ] **Step 3: Create /bend/novi page**

Renders BandForm for creation. Redirects to /bend/[id] on success.

- [ ] **Step 4: Create /bend/[id] page (band profile)**

Public band profile showing:
- Gradient header + band name
- City, genres, bio
- Members section with avatars, names, instruments, role badges, links to profiles
- "Šta tražimo" section with instrument needs
- "Pošalji poruku" sends to admin
- If user is admin: "Upravljaj" link

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add band creation, list, and profile pages"
```

---

### Task 9: Band Management & Invite System

**Files:**
- Create: `apps/web/app/(app)/bend/[id]/upravljanje/page.tsx`
- Create: `apps/web/app/(app)/bend/pozivnice/page.tsx`
- Create: `apps/web/components/band/invite-button.tsx`
- Create: `apps/web/components/band/invite-response.tsx`
- Create: `apps/web/components/band/member-list.tsx`

- [ ] **Step 1: Create management page**

Admin-only page at /bend/[id]/upravljanje:
- Edit band info (BandForm in edit mode)
- Members list with "Ukloni" button
- Pending invites with status
- "Obriši bend" button with confirmation dialog

- [ ] **Step 2: Create invite button**

Component shown on musician profiles (not own profile, only if user is admin of at least one band):
- Button "Pozovi u bend"
- Click opens dropdown listing bands where user is admin
- Select band → calls sendBandInvite → toast

- [ ] **Step 3: Create invite response page**

Page at /bend/pozivnice showing pending invites:
- Band name, genres, members, who invited
- Accept button (opens instrument picker dialog) / Decline button
- Calls respondToInvite action

- [ ] **Step 4: Create member-list component**

Reusable component showing band members:
- Avatar, name, instrument, role badge
- Link to profile
- If admin viewing: "Ukloni" button per member

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add band management, invites, and member system"
```

---

### Task 10: Navigation & Integration

**Files:**
- Modify: `apps/web/components/layout/navbar.tsx`
- Modify: `apps/web/app/(app)/dashboard/page.tsx`
- Modify: `apps/web/app/(app)/profil/[id]/page.tsx`
- Modify: `apps/web/app/(app)/pretraga/page.tsx`
- Modify: `apps/web/components/search/search-tabs.tsx`
- Modify: `apps/web/components/search/results-grid.tsx`
- Create: `apps/web/components/band/band-card.tsx`

- [ ] **Step 1: Update navbar dropdown**

Add "Moji bendovi" link to dropdown menu → /bend

- [ ] **Step 2: Add "Moji bendovi" to dashboard**

Add section after recommendations showing user's bands:
- Cards with band name, genre tags, member count
- "Kreiraj bend" CTA if no bands
- Link to /bend for full list

- [ ] **Step 3: Add invite button to musician profile**

Import InviteButton component. Show it on other musicians' profiles (not own).

- [ ] **Step 4: Create band-card.tsx**

Search result card for bands:
- Band name, city, member count, genres
- Instrument needs with urgency
- Link to /bend/[id]

- [ ] **Step 5: Wire up band search in pretraga**

- Import new searchBands
- Pass results to SearchTabs
- SearchTabs renders band results using new BandCard

- [ ] **Step 6: Update landing page band count**

Already done in Task 4 (`db.band.count()`).

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: integrate band system into navigation, dashboard, and search"
```

---

## Post-Implementation Checklist

- [ ] Run `npx tsc --noEmit` — zero errors
- [ ] Run `npx prisma migrate reset --force` to fresh seed
- [ ] Test: register new user (no type toggle)
- [ ] Test: create band from dashboard
- [ ] Test: view band profile with members
- [ ] Test: search bands tab
- [ ] Test: invite musician to band
- [ ] Test: accept/decline invite
- [ ] Test: manage band (edit, remove member, delete)
- [ ] Test: dashboard shows "Moji bendovi"
- [ ] Test: matching still works (musician ↔ band)
- [ ] Push to GitHub
