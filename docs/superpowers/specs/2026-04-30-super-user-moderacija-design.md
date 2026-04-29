# Super-User: Faza 1 — Moderacija

**Datum:** 30. april 2026.
**Status:** Design approved (brainstorm sesija 30.04). Sledeći korak: implementation plan.
**Dekompozicija celog Super-User panela:** Faza 1 (ovaj dokument) → Faza 2 Support tooling → Faza 3 Operativni nadzor. Faza 4 (Curation) izbačena iz roadmap-a.

---

## 1. Cilj i scope

Daje administratoru BandMatch-a alate da reaguje na prijavljene korisnike i sadržaj. Reactive, ne proactive.

**Šta rešava:**

- `Report` infrastruktura postoji u DB-u (model `Report` sa `PENDING/REVIEWED/RESOLVED/DISMISSED`) ali nema UI ni server actiona koji je obrađuju. Trenutno report-ovi padaju u prazno.
- Bez moderacije ne sme javni launch — abuser/spam-er nemamo čime da rešimo.
- Foundation (`User.isAdmin`, `/admin/*` ruta, audit log) je zajednički za buduće Faze 2 i 3.

**Non-goals (Faza 1):** vidi sekciju 9.

---

## 2. Foundational odluke (zaključeno u brainstormu)

| # | Odluka | Razlog |
|---|---|---|
| 1 | `User.isAdmin: Boolean` umesto role enum-a ili AdminUser tabele | Solo operator za sad; proširiv kasnije bez breaking change-a. |
| 2 | Dva tier-a kazne: **Warning** + **Hard ban**. Bez soft suspend-a. | Većina prijava je borderline → warn dovoljan. Pravi abuser → ban. Nema sive zone da se baci na 7 dana. |
| 3 | Cascading na ban-u: **hide-but-preserve** | Reverzibilno; un-ban vraća sve preko query-time filtera. Ne brišemo podatke. |
| 4 | Bend ADMIN ban: **auto-promote longest-tenured MEMBER** | Bend ostaje funkcionalan; samo ako nema drugih članova → bend obrisan. |
| 5 | Granularne content akcije (Hide media/review/event) | Proporcionalno; većina report-ova je o jednom artefaktu, ne celom user-u. |
| 6 | Polymorphic `Report` (`targetType` + `targetId`) | "Prijavi" dugme na svakom artefaktu → admin lendira direktno na sporno; ne triangulacija iz `details` teksta. |
| 7 | Novi `AdminAction` audit table umesto reuse `SecurityEvent` | SecurityEvent je auth-specific (login/password/token). AdminAction je polymorphic action log. |

---

## 3. Schema promene

```prisma
// === User ===
model User {
  // ...postojeće...
  isAdmin       Boolean   @default(false) @map("is_admin")
  bannedAt      DateTime? @map("banned_at")
  bannedReason  String?   @map("banned_reason") @db.Text
  bannedById    String?   @map("banned_by_id")
  warningCount  Int       @default(0) @map("warning_count")

  bannedBy      User?     @relation("bannedBy", fields: [bannedById], references: [id])
  bannedUsers   User[]    @relation("bannedBy")
  warnings      Warning[]
  adminActions  AdminAction[] @relation("adminActor")

  @@index([bannedAt])  // za "banned users" filter
}

// === Warning (audit + UI history) ===
model Warning {
  id         String   @id @default(cuid())
  userId     String   @map("user_id")
  reason     String   @db.Text
  issuedById String   @map("issued_by_id")
  createdAt  DateTime @default(now()) @map("created_at")

  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt])
  @@map("warning")
}

// === Report (extend postojeći) ===
model Report {
  id         String       @id @default(cuid())
  reporterId String       @map("reporter_id")
  reportedId String       @map("reported_id")  // uvek vlasnik problematičnog content-a
  targetType ReportTargetType @default(USER) @map("target_type")
  targetId   String       @map("target_id")    // za USER == reportedId
  reason     ReportReason
  details    String?      @db.Text
  status     ReportStatus @default(PENDING)
  createdAt  DateTime     @default(now()) @map("created_at")
  resolvedAt DateTime?    @map("resolved_at")

  reporter   User @relation("reporter", fields: [reporterId], references: [id])
  reported   User @relation("reported", fields: [reportedId], references: [id])

  @@index([status, createdAt])           // queue sort
  @@index([targetType, targetId])        // "ostali reports na ovaj artefakt"
  @@index([reportedId])                  // reports protiv user-a
  @@map("report")
}

enum ReportTargetType {
  USER
  MEDIA
  REVIEW
  EVENT
}

// === Hide flagovi (dodati na Media, Review, Event) ===
// Media / Review:
//   hiddenAt     DateTime?  @map("hidden_at")
//   hiddenById   String?    @map("hidden_by_id")
//   hiddenReason String?    @map("hidden_reason") @db.Text
//
// Event već ima cancelledAt koncept (videti current schema); reuse + dodati:
//   cancelledById  String?    @map("cancelled_by_id")
//   cancelledReason String?   @map("cancelled_reason") @db.Text
// Razlikujemo `Event.cancelledByAdmin` flag samo ako treba u UI distinkcija; inače dovoljno znati po `cancelledById === adminId`.

// === AdminAction (audit log) ===
model AdminAction {
  id         String          @id @default(cuid())
  actorId    String          @map("actor_id")
  action     AdminActionType
  targetType String          @map("target_type")  // 'user' | 'media' | 'review' | 'event' | 'report'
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

**Migracija:**
- Sve `User`/`Report` polje add-ovi su nullable ili sa default-om → backward compatible.
- Postojeći `Report` redovi: `targetType` default-uje na `USER`, `targetId = reportedId` (data migration u istoj `prisma migrate` operaciji).
- `Warning`, `AdminAction` su nove tabele.

---

## 4. Bootstrap, auth & route guard

### 4.1 Bootstrap admina

- ENV var: `ADMIN_EMAILS=email1@x.com,email2@y.com`.
- U `lib/auth.ts` `signIn` callback: ako `user.email` ∈ `ADMIN_EMAILS` i `user.isAdmin === false` → `prisma.user.update({ data: { isAdmin: true } })` (idempotent, samo prvi login po promeni env-a).
- Demo seed: `demo1@bandmatch.test` flag-ovan kao admin za testiranje.

### 4.2 Banovan login blokada

- Isti `signIn` callback proverava `user.bannedAt`. Ako postavljen → throw `"ACCOUNT_BANNED"`. Frontend hvata i redirektuje na `/banovan` sa razlogom (route je javna, ne traži session).
- Token version bump: `banUser` action radi `tokenVersion: { increment: 1 }` → instant logout svih aktivnih sesija banovanog usera (postojeći mehanizam).

### 4.3 Route guard

- Novi route group `app/(admin)/admin/...` sa sopstvenim layout-om (admin sidebar + breadcrumb).
- `middleware.ts`: dodati prefix matcher `/admin/:path*`. Izvuci sesiju, proveri `session.user.isAdmin`. Ako nije → response 404 (ne 403, ne expose-ujemo postojanje rute neauth-ovanim korisnicima).
- Server-side redundantni check: u svakom `page.tsx` ispod `/admin` poziv `await requireAdmin()` koji baca `notFound()` ako fail-uje.

### 4.4 `lib/admin.ts` helperi

```ts
export async function requireAdmin(): Promise<AdminUser>;     // throws notFound() ako nije
export async function isAdminViewer(): Promise<boolean>;       // za conditional UI
export async function logAdminAction(input: {
  action: AdminActionType;
  target: { type: string; id: string };
  reason?: string;
  metadata?: Record<string, unknown>;
}): Promise<void>;
```

### 4.5 Globalna nav stavka

Kad je `isAdmin === true` u glavnom app layout-u (`app/(app)/layout.tsx`), sidebar i `more-sheet` dobijaju **"Admin"** stavku (`Shield` ikonica) ispod "Moji bendovi". Vidljiva samo admin-ima (gate-ovano server-side u `lib/nav-items.ts` koji prima `isAdmin` flag).

---

## 5. Admin rute i UX

| Ruta | Svrha |
|---|---|
| `/admin` | Dashboard — stat kartice (pending reports, banned users, last 24h actions, total active users) |
| `/admin/prijave` | Glavni queue report-ova sa filterima |
| `/admin/prijave/[id]` | Drawer ili route za jedan report sa kontekstom + akcijama |
| `/admin/korisnici` | Searchable user list (filter: Active/Warned/Banned), inline ban/unban |
| `/admin/korisnici/[id]` | User detail — istorija (warnings/reports/hidden content) + action toolbar |
| `/admin/audit` | Chronological feed `AdminAction` |

### 5.1 Report queue (`/admin/prijave`)

- Default: filter `PENDING`, sort `createdAt desc`.
- Filter chip-ovi: status, target type (USER/MEDIA/REVIEW/EVENT), reason enum.
- Search po reporter/reported imenu/email-u.
- Red prikaz: status dot + reason badge + target type + reporter→reported imena + age + chevron.
- Klik red → side drawer (Sheet komponenta, postojeći pattern u app-u):
  - Full prijava (reason + details + reporter + datum).
  - **Inline preview targeta**: profile mini-card / media thumb / review tekst / event card.
  - "Ostali reports protiv ovog usera: 3 PENDING, 1 RESOLVED" link.
  - Action toolbar (sekcija 6).

### 5.2 User list (`/admin/korisnici`)

Tabela: Avatar / Ime / Email / Grad / Status badge / Created / Last active / Actions (Ban / Detail).
Filter chip-ovi: `Svi` `Aktivni` `Sa upozorenjem (warningCount > 0)` `Banovani`.
Search po name/email.

### 5.3 User detail (`/admin/korisnici/[id]`)

- Embedded javna profilna kartica (read-only preview).
- Tabovi (default: **Akcije**): **Akcije** (warn/ban toolbar) | **Reports protiv** | **Reports koje je podneo** | **Sakriven sadržaj** | **Audit istorijat**.

### 5.4 Audit log (`/admin/audit`)

Linearna lista AdminAction: `[Time] {actorName} → {action} → {targetType}#{id} ({reason})`.
Filter: actor / action type / target type / datum range.

---

## 6. Action toolkit

### 6.1 Server actions

```ts
// actions/admin/users.ts
warnUser(userId: string, reason: string)
banUser(userId: string, reason: string)
unbanUser(userId: string, reason?: string)

// actions/admin/content.ts
hideMedia(mediaId: string, reason: string)
unhideMedia(mediaId: string)
hideReview(reviewId: string, reason: string)
unhideReview(reviewId: string)
cancelEvent(eventId: string, reason: string)   // (admin-cancelled, vs. user-cancelled)
restoreEvent(eventId: string)

// actions/admin/reports.ts
resolveReport(reportId: string, note?: string)
dismissReport(reportId: string, note?: string)
markReviewed(reportId: string)
```

Svi pozivaju `requireAdmin()` + `logAdminAction()`. Svi destruktivni traže obavezan `reason` validation.

**Auto-resolve report iz drawer-a:** kad admin trigger-uje akciju (warn/ban/hide/cancel) iz report drawer-a, sledeći action u istoj transakciji označava taj report kao `RESOLVED` (uz `AdminAction.metadata.reportId`). Reporter dobija samo jedan "razmotreno" notif. `markReviewed`/`dismissReport` koriste se kad admin hoće da označi report bez izvršavanja akcije nad targetom.

### 6.2 Ban cascade transakcija

`banUser(userId, reason)` u `prisma.$transaction`:

1. `User.update`: `bannedAt`, `bannedReason`, `bannedById`, `tokenVersion: { increment: 1 }`.
2. **Bandovi:** za svaki bend gde je banovan user **jedini** ADMIN:
   - Ako ima drugih MEMBER-a: longest-tenured (`joinedAt asc`) → `BandMember.role = ADMIN`.
   - Ako nema drugih članova: `Band.delete` (cascade po membership preko `onDelete: Cascade`).
3. **Eventi:** `Event.update` koje je kreirao → `cancelledAt = now`, `cancelledById = adminId`, `cancelledReason = "Kreator banovan"`.
4. **Pending invites:** `BandInvite` (sent ili received) sa `status=PENDING` → `status=CANCELED`.
5. `AdminAction.create` sa `metadata: { cascadedBands, cascadedEvents, promotedMembers }` (brojevi za kasniji audit).

### 6.3 Unban

- `User.update`: clear `bannedAt`/`bannedReason`/`bannedById`, `tokenVersion: { increment: 1 }`.
- **Cascade NE rollback-ujemo:**
  - Bend promotions ostaju (admin može ručno da prebaci role).
  - Cancelled eventi ostaju cancelled (admin može `restoreEvent` zasebno).
- Public surface-ovi se auto-vraćaju preko query filtera (sledeći fetch ga vidi).

### 6.4 Query filter pattern

Sva public-facing query mesta moraju filtrirati banovane user-e i hidden content. Lista:

- `lib/matching.ts` — `getRecommendedMusicians`, `getMusicianMatchesBatch`, `scoreMusicianPair` candidate pool.
- `actions/musicians.ts` — search, paginate.
- `actions/events.ts` — `getUpcomingEventsInCity` (već filtrira `cancelledAt`?), event list.
- `actions/band.ts` — band members display, band openings.
- `app/profil/[id]/page.tsx` — vraća `notFound()` ako `user.bannedAt !== null`.
- `actions/messages.ts` — block creation novih konverzacija sa banovanim, ali read-only history druge strane ostaje.
- `lib/profile.ts` `getPublicProfile()` — null/throw za banovane.
- `Media`/`Review` rendering: `where: { hiddenAt: null }` osim ako viewer === owner (vidi 6.5).

### 6.5 Owner-side UX za sakriven sadržaj

**Vlasnik** sakrivenog artefakta vidi ga u svom profilu/dashboard-u sa **"Sakriveno od strane administracije"** badge-om i razlogom. Ne može da edituje (read-only do unhide), ne briše ga (mora kontaktirati admina). Public ne vidi ništa.

### 6.6 Banovan user na login-u

- Login attempt → `signIn` baca `ACCOUNT_BANNED`.
- Frontend redirektuje na `/banovan?reason={encoded}`.
- Stranica: poruka "Tvoj nalog je banovan." + razlog + kontakt link na admin email.

### 6.7 UI patterni za destruktivne akcije

- `AlertDialog` sa textarea-om za **obavezan razlog** (min 5 karaktera) + confirm dugme.
- Posle akcije: `toast.success` + queue/list revalidate.
- Action button mapping u report draweru:

| Target type | Akcije |
|---|---|
| USER | `Upozori` `Banuj` `Reši (bez akcije)` `Odbij` |
| MEDIA | `Sakrij` `Banuj autora` `Reši` `Odbij` |
| REVIEW | `Sakrij` `Banuj autora` `Reši` `Odbij` |
| EVENT | `Otkaži` `Banuj autora` `Reši` `Odbij` |

---

## 7. Notifikacije

| Trigger | Adresat | Kanal | Sadržaj |
|---|---|---|---|
| Warn user | warn-ovani user | In-app (`Notification`) | "Dobio si upozorenje od administracije: *{razlog}*. Ponavljanje može dovesti do bana." |
| Ban user | banovani user | Email (Resend) | "Tvoj BandMatch nalog je banovan. Razlog: *{razlog}*. Ako smatraš da je greška, odgovori na ovaj email." |
| Unban user | unbanovani user | Email | "Tvoj BandMatch nalog je vraćen. Možeš se ponovo prijaviti." |
| Hide content | vlasnik | In-app | "Tvoja *{slika/recenzija/događaj}* je sakrivena. Razlog: *{razlog}*." |
| Resolve/Dismiss report | reporter | In-app (jednom po reportu) | "Hvala, vaša prijava je razmotrena." (bez detalja — sprečava retaliation.) |

**Šta admin NE šalje:**

- Reporter ne saznaje koju je akciju admin preduzeo (samo da je razmotreno).
- Banovan user ne saznaje ko ga je banovao.
- Watchlist / drugi useri ne dobijaju ništa.

**Email šabloni:** `emails/account-banned.tsx`, `emails/account-unbanned.tsx` u postojećem Resend setup-u sa `{name}`/`{reason}` slot-ovima.

---

## 8. Frontend "Prijavi" dugmad (extend report touchpoints)

Trenutno: `ReportButton` postoji samo na `/profil/[id]`. Treba dodati:

- `MediaCard` (na profilu, dashboard-u, u dijalozima): `MoreHorizontal` dropdown → "Prijavi sliku/video".
- `ReviewCard`: isti dropdown → "Prijavi recenziju".
- `EventCard` (na `/dogadjaji` listi i `/dogadjaji/[id]` detalju): isti pattern → "Prijavi događaj".

Reuse postojeći `ReportButton` dialog — refactor da prima `targetType`/`targetId`/`reportedId` kao props.

---

## 9. Non-goals (svesno isključeno iz Faze 1)

- **Multi-role (moderator vs admin)** — dodajemo kad treba ekipa.
- **Soft suspend / time-bound ban** — samo warn/permanent ban; granularniji modeli kasnije.
- **"View as user" / impersonate** — Faza 2 (Support tooling).
- **Bulk akcije** (banuj 5 odjednom, sakrij sve njegove media) — YAGNI dok volume ne raste.
- **Appeals workflow u UI-u** — banovani odgovara na ban email; admin rešava ručno.
- **Auto-moderation** (profanity filter, rate limit DM, ML scan slika) — kasnije.
- **Admin invite flow u UI-u** — bootstrap kroz env var.
- **Analytics / metrics dashboard** — Faza 3.
- **Featured / verified badge** — odbačeno iz roadmap-a.
- **Email notifikacije RSVP-ovcima cancelled event-a** — `/dogadjaji/[id]` će prikazati "Otkazano"; bez email blasta.

---

## 10. Rizici i open questions

- **Postojeći `Event.cancelledAt`** — pre implementacije proveriti tačnu schema i ponašanje; možda ne treba novi `CANCEL_EVENT` ako se admin-cancel meshuje sa user-cancel po `cancelledById !== creatorId`.
- **`Notification` model šape** — verifikovati da li podržava admin-source notifikacije ili treba nov `source` enum.
- **`Resend` u dev mode** — emaili idu kroz `onboarding@resend.dev` (vidi handoff); za ban email-ove trebamo verifikovani domen pre javne verzije.
- **Demo seed reports** — treba seed-ovati par PENDING report-ova različitih `targetType`-ova da se panel može testirati odmah.

Open questions koje rešavamo u implementation planu:

1. Da li `requireAdmin()` baca `notFound()` ili redirect na `/`? (Verovatno notFound za stealth.)
2. Polazna stranica `/admin` — pravimo sopstveni stat helper, ili reuse postojećih `count()` query-ja u dashboard-u?
3. Jedan transakcioni `banUser` ili koreografija sa odvojenim `banUserCore` + sync helpers (lakše za testiranje)?
