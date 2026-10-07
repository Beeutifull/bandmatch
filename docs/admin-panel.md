# Admin Panel — Faza 1 (Moderacija)

Pristupa se preko `/admin`. Vidljivo samo userima kojima je `is_admin = true`. Naloge bez admin flag-a ruta vraća 404 (stealth — ne odajemo postojanje rute).

## Bootstrap admina

Postavi u `.env.local` (i `.env.example` za druge developere):

```
ADMIN_EMAILS=email1@x.com,email2@y.com
```

Pri sledećem login-u, ti useri se promovišu u admin-e (idempotent, samo prvi put). Demo seed flag-uje `demo1@bandmatch.test` automatski preko ENV-a.

## Rute

| Ruta | Svrha |
|---|---|
| `/admin` | Pregled — stat kartice (pending prijave, banovani, akcije 24h, aktivni useri) |
| `/admin/prijave` | Queue prijava (filter: status, target type, reason) |
| `/admin/prijave/[id]` | Detalj prijave + action toolbar |
| `/admin/korisnici` | User list (filter: aktivan / sa upozorenjem / banovan) |
| `/admin/korisnici/[id]` | User detail sa tabovima (Akcije, Reports protiv, Podneo, Sakriven sadržaj, Audit) |
| `/admin/audit` | Audit log (sve admin akcije, sortiran po datumu) |

Banovan user prilikom login-a redirektuje se na javnu rutu `/banovan`.

## Akcije

| Akcija | Efekat |
|---|---|
| `Upozori` | In-app notifikacija + `warningCount++` + audit |
| `Banuj` | `User.bannedAt` set, `tokenVersion++` (instant logout), cascade: bend ADMIN promote/delete, eventi cancel, pending invite delete + email |
| `Skini ban` | `bannedAt = null`, `tokenVersion++` + email; cascade NE rollback (eventi/bandovi ostaju) |
| `Sakrij media/recenziju` | `hiddenAt`/`hiddenById`/`hiddenReason` set + notif owneru; vlasnik vidi sa "Sakriveno" badge-om |
| `Otkaži događaj` | `cancelledAt` set + banner na detail page-u; sakriven iz `/dogadjaji` lista |
| `Reši (bez akcije)` | Status RESOLVED + reporter notif "razmotreno" |
| `Odbij` | Status DISMISSED + reporter notif |
| `Označi pregledanim` | Status REVIEWED, **bez notif-a** (vraćaš se kasnije) |

## Polymorphic Report

Reports targetuju entitete kroz `targetType` (USER/MEDIA/REVIEW/EVENT) + `targetId`. "Prijavi" dugme dostupno na profilu, media kartici, recenziji i event detail-u (kroz dropdown menu sa tri tačke). Postojeća akcija u report drawer-u zna direktno na sporni artefakt (admin lendira sa `Sakrij media` umesto detektivskog rada).

## Audit log

Svaka admin akcija je zapisana u `admin_action` tabeli (append-only) sa actor, action type, target, optional reason i metadata (npr. cascade brojevi za ban). Pristup preko `/admin/audit`.

## Email notifikacije

- **Ban:** template `account-banned.tsx`, šalje se preko Resend (`lib/email.ts:sendBannedEmail`).
- **Unban:** template `account-unbanned.tsx`.
- Ostale notifikacije idu in-app (`Notification` model, vidi tipove `ADMIN_WARNING`, `CONTENT_HIDDEN`, `REPORT_REVIEWED`).

## Dev/test workflow

1. `pnpm --filter web prisma migrate dev` — primeni migracije.
2. `pnpm seed` (iz `apps/web/`) — seedovaće 3–5 demo prijava različitih `targetType`-ova.
3. `pnpm dev`, login `demo1@bandmatch.test` / `Demo123!` (admin po default-u).
4. `/admin/prijave` → klik prijavu → drawer → testiraj akcije.

## Što je svesno isključeno (Faza 1)

- Multi-role (moderator vs admin).
- Soft suspend / time-bound ban.
- Bulk akcije.
- Appeals workflow u UI (banovani odgovara na ban email; admin rešava ručno).
- Auto-moderation (rate limit, profanity filter).
- Analytics dashboard (Faza 3).

---

## Uloge i škole (2026-10-07)

Admin panel ima dve uloge:

| Uloga | Kako se dobija | Šta vidi |
|---|---|---|
| **Super admin** | `ADMIN_EMAILS` u env-u (polje `user.is_admin`) | Sve: pregled, analitika, škole, prijave, korisnici, audit |
| **Osoblje škole** | Super admin ga dodaje na stranici škole, po emailu postojećeg naloga (`user.staff_school_id`) | Samo „Moja škola“: kodovi i polaznici svoje škole |

Svaka admin stranica sama proverava ulogu (`requireSuperAdmin` ili `requireSchoolManager`); layout i middleware samo puštaju obe uloge u panel. Osoblje ne mora da ima muzičarski profil.

### Tok verifikacije polaznika

1. Super admin pravi školu na `/admin/skole` i dodaje osoblje.
2. Osoblje (ili super admin) na `/admin/skole/[id]` pravi kodove: broj (1–100), program, rok važenja.
3. Polaznik na javnoj stranici `/skola/[slug]` unosi kod (oblik `XXXX-XXXX`, velika i mala slova i crtica su svejedno).
4. Kod se troši atomski i dobija se `SchoolVerification` sa programom iz koda. Bedž se vidi na profilu.
5. Osoblje može da opozove neiskorišćen kod ili da ukine verifikaciju polazniku koji više ne ide u školu.

Zaštite: unos koda je ograničen na 10 pokušaja u 15 minuta po korisniku; kodovi su iz kriptografskog generatora (31^8 kombinacija); neaktivna škola ne prihvata kodove i nema javnu stranicu. Sve akcije idu u audit log (`SCHOOL_*`).

Verifikacije napravljene pre ovog sistema (izmišljeni `SV-…` kodovi) ostaju; osoblje ih po potrebi ukida sa liste polaznika.
