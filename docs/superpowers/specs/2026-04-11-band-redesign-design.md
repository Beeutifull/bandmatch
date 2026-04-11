# Band System Redesign — Design Spec

## Problem

Bands are currently user accounts with `type: "BAND"`. This is wrong — a band should be a group entity that musicians create and join. A musician who is in a band can't also appear as an individual in search.

## Solution

Remove `UserType` enum. All users are musicians. Bands are independent entities with membership, admin roles, and invite system.

## Database Schema Changes

### Remove
- `UserType` enum (MUSICIAN | BAND)
- `User.type` field
- `BandProfile` model (replaced by `Band`)
- `BandGenre` model (replaced by new BandGenre referencing Band)
- `BandInstrumentNeed` model (replaced by new version referencing Band)
- All demo users with `type: "BAND"` and their associated data

### New Models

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

### User Model Changes

```prisma
model User {
  // REMOVE: type UserType?
  // ADD:
  bandsCreated    Band[]        @relation("bandCreator")
  bandMemberships BandMember[]
  invitesReceived BandInvite[]  @relation("invitesReceived")
  invitesSent     BandInvite[]  @relation("invitesSent")
  // REMOVE: bandProfile BandProfile?
}

model Instrument {
  // ADD:
  bandMembers BandMember[]
}
```

### Notification Type Addition

```prisma
enum NotificationType {
  // existing...
  BAND_INVITE    // new
  BAND_ACCEPTED  // new
}
```

## UI Flows

### Flow 1: Create Band
- Dashboard shows "Kreiraj bend" button (or "Moji bendovi" section)
- /bend/novi — multi-step form (5 steps):
  1. Osnovne info (name, bio, city, foundedYear)
  2. Žanrovi (multi-select badges)
  3. Šta tražimo (instrument needs with urgency)
  4. Detalji (rehearsalFreq, hasGigs, repertoireDesc)
  5. Linkovi (website, instagram, youtube, phone)
- Creator automatically becomes ADMIN member
- Redirect to /bend/[id] after creation

### Flow 2: Invite Members
- Admin visits musician profile (/profil/[id])
- Sees "Pozovi u bend" button (only visible to band admins, not on own profile)
- Click opens modal/dropdown listing bands where user is admin
- Select band → send invite → musician gets BAND_INVITE notification
- Musician sees invite in notifications or /bend/pozivnice
- Accept → pick instrument → become MEMBER
- Decline → invite closed

### Flow 3: Band Profile (/bend/[id])
- Gradient header + band name
- City, genres, bio
- MEMBERS section: list with avatar, name, instrument, role badge (Admin/Član), link to profile
- WHAT WE NEED section: instrument needs
- Audio/video (future)
- "Pošalji poruku" sends to admin
- Reviews (future)

### Flow 4: Band Management (/bend/[id]/upravljanje)
- Only accessible by admin
- Edit band info (same form as creation)
- Members list with "Ukloni" button
- Pending invites with status
- "Obriši bend" with confirmation dialog

### Flow 5: Navigation Changes
- Navbar dropdown: add "Moji bendovi" link → /bend
- Dashboard: "Moji bendovi" section showing bands where user is member/admin + "Kreiraj bend" CTA
- Search: "Bendovi" tab queries Band model instead of BandProfile
- Registration: remove Muzičar/Bend toggle, all users register as musicians

## Auth Changes

- Remove `UserType` enum reference from auth callbacks
- Remove `userType` from JWT token and session
- Remove `types/next-auth.d.ts` userType declarations
- Registration form: remove type toggle, always create as musician

## Search & Matching Changes

- `searchBands()` queries `Band` model instead of `BandProfile`
- `getMatchesForMusician()` queries `Band` instead of `BandProfile`
- `getMatchesForBand()` queries from `Band` perspective
- Matching algorithm logic unchanged — just different table names

## Routing

| Route | Description |
|---|---|
| /bend | My bands list |
| /bend/novi | Create band form |
| /bend/[id] | Public band profile |
| /bend/[id]/upravljanje | Band management (admin only) |
| /bend/pozivnice | Pending invites for current user |

## Seed Data Changes

- Delete all demo users with `@bandmatch.test` email that had type BAND
- Create 5 demo bands using the new Band model
- Each band created by a demo musician (admin)
- Add 2-3 BandMember entries per band
- Add genres and instrument needs per band

## Files Affected

### Delete/Major Rewrite
- `components/profile/band-form.tsx` → rewrite as `components/band/band-form.tsx`
- `components/profile/band-card.tsx` → rewrite as `components/band/band-card.tsx`

### Modify
- `prisma/schema.prisma` — new models, remove old
- `prisma/seed.ts` — new band seeding
- `lib/auth.ts` — remove userType from callbacks
- `lib/validators.ts` — remove type from registerSchema, update bandProfileSchema
- `lib/matching.ts` — query Band instead of BandProfile
- `types/next-auth.d.ts` — remove userType
- `actions/auth.ts` — remove type from register
- `actions/profile.ts` — remove upsertBandProfile, remove bandProfile references from getMyProfile
- `actions/search.ts` — searchBands queries Band
- `app/(auth)/registracija/page.tsx` — remove toggle
- `app/(app)/dashboard/page.tsx` — add "Moji bendovi" section, remove bandProfile references
- `app/(app)/profil/[id]/page.tsx` — remove bandProfile display
- `app/(app)/profil/izmeni/page.tsx` — remove band form conditional
- `app/(app)/pretraga/page.tsx` — update band results
- `app/(app)/sacuvano/page.tsx` — update band display
- `components/layout/navbar.tsx` — add "Moji bendovi" to dropdown
- `components/search/results-grid.tsx` — update band card props

### Create New
- `actions/band.ts` — CRUD: createBand, updateBand, deleteBand, getBand, getMyBands
- `actions/band-invite.ts` — sendInvite, acceptInvite, declineInvite, getPendingInvites
- `components/band/band-form.tsx` — multi-step create/edit form
- `components/band/band-card.tsx` — search result card
- `components/band/member-list.tsx` — members display
- `components/band/invite-button.tsx` — "Pozovi u bend" button with band selector
- `components/band/invite-response.tsx` — accept/decline invite UI
- `app/(app)/bend/page.tsx` — my bands list
- `app/(app)/bend/novi/page.tsx` — create band
- `app/(app)/bend/[id]/page.tsx` — band public profile
- `app/(app)/bend/[id]/upravljanje/page.tsx` — band management (admin)
- `app/(app)/bend/pozivnice/page.tsx` — pending invites
