# BandMatch — Kompletnost aplikacije: Šta fali

## Stranice koje ne postoje a trebaju

| # | Stranica | Status | Prioritet |
|---|---|---|---|
| 1 | `/podesavanja` — Settings (lozinka, email, notifikacije, brisanje naloga) | NE POSTOJI | KRITIČNO |
| 2 | Custom 404 stranica | Default Next.js | SREDNJI |
| 3 | `/o-platformi` — About page | Definisana kao public ruta ali ne postoji | NIZAK |
| 4 | `/za-skole` — Info za škole partnere | Definisana kao public ruta ali ne postoji | NIZAK |
| 5 | Forgot password / reset stranica | NE POSTOJI | KRITIČNO |

## Funkcionalnosti koje fale

### Kritično (mora za launch)

| # | Feature | Problem | Fajlovi |
|---|---|---|---|
| 1 | Promjena lozinke | Nema nigde u aplikaciji | Treba: /podesavanja |
| 2 | Zaboravljena lozinka | Nema "Forgot password" na login-u | Treba: /zaboravljena-lozinka, email flow |
| 3 | Brisanje naloga | GDPR/ZZPL zahtijeva. Nema opcije | Treba: /podesavanja + server action |
| 4 | Email verifikacija | Registracija bez potvrde emaila | Treba: verifikacioni email + stranica |
| 5 | Profilna slika se ne prikazuje | User.image postoji ali avatar svugde prikazuje inicijal umjesto slike | Treba: navbar, kartice, profil, chat |

### Važno (poboljšava iskustvo)

| # | Feature | Problem | Fajlovi |
|---|---|---|---|
| 6 | Edit event | Može kreirati i obrisati ali NE editovati | actions/events.ts, nova stranica |
| 7 | Delete poruke | Ne može obrisati poslatu poruku | actions/messages.ts, chat-window.tsx |
| 8 | Delete review | Ne može obrisati svoju recenziju | actions/reviews.ts |
| 9 | Notifikacije - mark all read | Nema dugmeta, samo pojedinačno | notification-bell.tsx |
| 10 | Online status lažan | Zelena tačka "Online" ali nema pravu logiku | poruke/[id]/page.tsx |
| 11 | Paginacija na dashboardu | 50+ preporuka se prikazuju sve odjednom | dashboard/page.tsx |
| 12 | Profil completeness indikator | Nema prikaz koliko je profil popunjen | dashboard/page.tsx ili profil |

### UX poboljšanja

| # | Problem | Opis |
|---|---|---|
| 13 | Onboarding flow | Novi korisnik vidi prazan dashboard, nema vodič. Treba: stepper ili wizard koji ga vodi do popunjenog profila |
| 14 | Prazan profil pretražuje | Može da pretražuje bez profila — matching ne radi. Treba: prompt da prvo napravi profil |
| 15 | Confirm dialozi nedostaju | Neka brisanja imaju potvrdu a neka ne — treba ujednačiti |
| 16 | Loading state na formama | Neke forme nemaju disabled dugme dok se čuva |
| 17 | Back navigacija | Samo profil ima "Nazad" link — ostale stranice nemaju |
| 18 | Search prazan state | "Nema rezultata" bez sugestija — treba predložiti šta da promijeni |
| 19 | Logout pouzdanost | Session ostane cached ponekad nakon logout-a |

## Predložen redosled rada

### Sprint 1: Settings + Auth fixes
- Settings stranica (/podesavanja) sa promjenom lozinke i brisanjem naloga
- Forgot password flow
- Email verifikacija
- Profilna slika prikaz svugde

### Sprint 2: CRUD kompletnost
- Edit event
- Delete poruke
- Delete review
- Mark all notifications read
- Paginacija dashboard

### Sprint 3: UX polish
- Onboarding flow za nove korisnike
- Confirm dialozi
- Loading states
- Back navigacija
- Search prazan state
- Online status logika
- Custom 404
- About + Za škole stranice

---

*Created: 2026-04-12*
*Status: Analiza kompletna, čeka prioritizaciju*
