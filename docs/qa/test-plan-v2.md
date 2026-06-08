# BandMatch — Plan ručnog testiranja (v2.0)

> Kompletan spisak testova za potvrdu da aplikacija radi besprekorno. Utemeljen na analizi koda
> (server akcije, validatori, middleware, socket, admin akcije) — ne na pretpostavkama.
>
> **Zamenjuje** `user-test-plan.md` (v1.0, 14. apr 2026). v1 ostaje u repou kao referenca dok se v2
> ne overi. Razlike u odnosu na v1: tačni validacioni brojevi iz trenutnog koda, dubina admin/
> moderacije (ban-cascade, hide/cancel, audit, warn, invalidacija sesije), glass-redizajn regresija
> (light **i** dark po svakoj strani), i sekcija „Rizična područja" sa sumnjivim mestima.

**Verzija:** 2.0 · **Datum:** 2026-06-08 · **Ukupno:** ~150 provera

---

## 📋 Kako koristiti

1. Idi grupu po grupu (neke zavise od prethodnih — npr. moraš biti onboardovan da bi koristio app).
2. Za svaki test proveri **Očekivano**. Označi: ☑️ prošlo · ❌ palo (upiši šta se desilo u **Beleška**).
3. **Tema:** osim ako nije drugačije naznačeno, svaku vizuelnu proveru radi i u **light** i u **dark** temi (toggle u sidebar-u/navbar-u). Glass dizajn mora da radi u obe.
4. Drži **DevTools → Console** i **Network** otvoren ceo test — crvene linije = bag (vidi T-PERF grupu).

### Legenda prioriteta
- **P0** — kritično, mora raditi (auth, plaćeni/destruktivni tokovi, pristupna kontrola).
- **P1** — važno (glavne funkcije, validacije, dozvole).
- **P2** — UX/polish (izgled, poruke, edge slučajevi niskog rizika).

---

## 🛠️ Priprema okruženja (jednom)

| ID | Korak | Očekivano |
|----|-------|-----------|
| P-1 | `cd apps/web && pnpm dev` | Server na `http://localhost:3000`, `✓ Ready` |
| P-2 | `pnpm prisma db seed` | ~15 muzičara, 5 bendova, 20 žanrova, 22 instrumenta, škola SuperVoice |
| P-3 | Media worker radi (ako se testira video upload) | `PROCESSING → READY` prelaz radi |
| P-4 | SMTP/email dev podešen (Resend/Mailtrap/console) | Verifikacioni/reset mejlovi vidljivi negde |
| P-5 | Otvoriti dva browser profila/inkognito | Za realtime poruke i notifikacije |

### 🔑 Test nalozi (iz seed-a)
- **Običan korisnik A** — `demo1@bandmatch.test` (onboardovan, ima profil/medije).
- **Običan korisnik B** — `demo2@bandmatch.test` (za poruke/recenzije/pozivnice između A i B).
- **Admin** — nalog čiji je email u `ADMIN_EMAILS` env varijabli (proveri `.env`).
- **Svež nalog** — registruješ ga tokom testa (za onboarding + brisanje naloga).
- **OAuth nalog** — Google/Facebook (ako su provajderi konfigurisani).

> ⚠️ Brisanje naloga (T-SET-10) je **nepovratno** — koristi isključivo svež/test nalog.

---

## 🎨 GRUPA 0 — Glass redizajn (vizuelna regresija)

> Posle redizajna SVE app strane koriste glass jezik. Proveri u **obe teme** da: (a) grid+glow
> pozadina je vidljiva ali suptilna, (b) glass kartice imaju lift/ivicu i čitljiv tekst, (c) forme su
> definisane (jasne, ne „blatnjave"), (d) nema „pobeglih" pozadina iza neprozirnog sadržaja.

| ID | Strana | Očekivano (light + dark) | P |
|----|--------|--------------------------|---|
| T-UI-01 | `/dashboard` | grid+glow, glass kartice, gradijent ime | P2 |
| T-UI-02 | `/pretraga` | glass kartice muzičara/bendova; FilterBar definisan panel | P2 |
| T-UI-03 | `/dogadjaji` | glass event kartice sa obojenom levom ivicom po tipu | P2 |
| T-UI-04 | `/dogadjaji/[id]` | glass paneli (event, RSVP, učesnici) | P2 |
| T-UI-05 | `/dogadjaji/novi` | forma definisana, backdrop u marginama | P2 |
| T-UI-06 | `/poruke` + `/poruke/[id]` | glass paneli; chat čitljiv; aktivna konverzacija istaknuta | P2 |
| T-UI-07 | `/bend` + `/bend/[id]` | glass kartice/paneli; gradijent baner na detalju | P2 |
| T-UI-08 | `/bend/novi`, `/pozivnice`, `/[id]/upravljanje` | forme definisane; danger-zona zadržava destruktivnu ivicu | P2 |
| T-UI-09 | `/profil/[id]` + tabovi (Pregled/Mediji/Oprema/Recenzije) | glass hero + paneli; match-card glass | P2 |
| T-UI-10 | `/profil/izmeni` | sekcije forme definisane, backdrop u marginama | P2 |
| T-UI-11 | `/sacuvano` | glass kartice | P2 |
| T-UI-12 | `/podesavanja` | Card sekcije definisane na backdrop-u | P2 |
| T-UI-13 | `/admin` + podstrane | backdrop preko admin layout-a, glass stat-kartice, tabele čitljive | P2 |
| T-UI-14 | Theme toggle uživo | prebacivanje light↔dark ne lomi nijednu stranu, bez „bljeska" nestilovanog | P1 |

---

## 🔐 GRUPA 1 — Autentifikacija i nalog

### Registracija
| ID | Test | Koraci → Očekivano | P |
|----|------|--------------------|---|
| T-AUTH-01 | Registracija (happy) | Ime≥2, validan email, lozinka≥8 + veliko slovo + broj → nalog kreiran, redirect `/proveri-email?email=…`, stigao verifikacioni mejl | P0 |
| T-AUTH-02 | Email već postoji | Registruj sa zauzetim email-om → „Email je već registrovan" | P1 |
| T-AUTH-03 | Slaba lozinka — kratka | <8 karaktera → „Lozinka mora imati bar 8 karaktera" | P1 |
| T-AUTH-04 | Slaba lozinka — bez velikog | „abcdefg1" → „…mora sadržati veliko slovo" | P1 |
| T-AUTH-05 | Slaba lozinka — bez broja | „Abcdefgh" → „…mora sadržati broj" | P1 |
| T-AUTH-06 | Ime prekratko | 1 karakter → „Ime mora imati bar 2 karaktera" | P2 |
| T-AUTH-07 | Nevalidan email | „abc@" → „Unesite validan email" | P2 |
| T-AUTH-08 | Rate limit registracije | 6 pokušaja/15min za isti email → „Previše pokušaja…" (limit **5 / 15 min**) | P1 |

### Verifikacija email-a
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-AUTH-09 | Validan token | klik linka iz mejla → „Email potvrđen", može login | P0 |
| T-AUTH-10 | Nevalidan/nepostojeći token | „Link nije validan" | P1 |
| T-AUTH-11 | Istekao token (>24h) | „Link je istekao/nije validan" | P1 |
| T-AUTH-12 | Resend verifikacije | na `/proveri-email` → uvek „poslato" (anti-enumeration), limit **3 / 10 min** | P1 |
| T-AUTH-13 | Resend za nepostojeći/već-verifikovan email | i dalje prikazuje „poslato" (mejl se NE šalje) | P2 |

### Prijava / Odjava / OAuth
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-AUTH-14 | Login tačni podaci | redirect `/dashboard` (ili `/onboarding` ako nije završen) | P0 |
| T-AUTH-15 | Pogrešna lozinka | „Pogrešan email ili lozinka" | P0 |
| T-AUTH-16 | Login neverifikovan | poruka + link na `/proveri-email?email=…` | P1 |
| T-AUTH-17 | Login banovan | redirect na `/banovan` (+ razlog ako prosleđen) | P0 |
| T-AUTH-18 | Login OAuth-only nalog lozinkom | „Pogrešan email ili lozinka" (nema passwordHash) | P1 |
| T-AUTH-19 | Google/Facebook login | uspešan, kreira nalog, email auto-verifikovan | P1 |
| T-AUTH-20 | OAuth banovan | login odbijen | P1 |
| T-AUTH-21 | Odjava | sesija pukne, redirect na landing/login | P0 |
| T-AUTH-22 | Već ulogovan poseti `/prijava` | redirect na app | P2 |

### Resetovanje lozinke (unauth)
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-AUTH-23 | Zahtev za reset | `/zaboravljena-lozinka` → uvek „ako nalog postoji…", limit **3 / 10 min** | P1 |
| T-AUTH-24 | Reset preko linka (happy) | nova lozinka (ista pravila) → email auto-verifikovan, redirect `/prijava` | P0 |
| T-AUTH-25 | Reset istekao token (>1h) | „Link je istekao ili iskorišćen" | P1 |
| T-AUTH-26 | Reset iskorišćen token (2. put) | „Link je istekao ili iskorišćen" (token se konzumira) | P1 |
| T-AUTH-27 | Reset za OAuth-only nalog | zahtev „poslato", ali mejl se NE šalje (nema šta resetovati) | P2 |

### Zaštita ruta / onboarding gate (middleware)
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-AUTH-28 | Neprijavljen → `/dashboard` | redirect `/prijava?callbackUrl=/dashboard` | P0 |
| T-AUTH-29 | Posle login-a vrati na callbackUrl | vrati na traženu stranu | P1 |
| T-AUTH-30 | Onboarding gate | ulogovan bez završenog onboarding-a na bilo kojoj app strani → redirect `/onboarding` | P0 |
| T-AUTH-31 | Banovan tokom aktivne sesije | sledeća akcija → forced logout (preko `tokenVersion`/`bannedAt` u JWT) | P0 |
| T-AUTH-32 | Non-admin → `/admin` | **404** (stealth) | P0 |

---

## 🧭 GRUPA 2 — Onboarding wizard

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-ONB-01 | Korak 1 (O tebi) | grad≥2, **bio≥30** (max 2000), godina rođenja 1920–(tek.god.−5) opciono | P0 |
| T-ONB-02 | Korak 1 — bio prekratak | <30 karaktera → greška | P1 |
| T-ONB-03 | Korak 2 (Muzika) | nivo iskustva (obavezno) + **≥1 instrument** + **≥1 žanr** | P0 |
| T-ONB-04 | Korak 2 — 0 instrumenata/žanrova | greška, ne pušta dalje | P1 |
| T-ONB-05 | Korak 3 (Saradnja) | **≥1** iz lookingFor (BAND/JAM/STUDIO/TEACHING/GIG/COLLAB); availableDays opciono | P0 |
| T-ONB-06 | Korak 4 (Kontakt) | sve opciono; URL polja moraju počinjati sa „http" | P1 |
| T-ONB-07 | Završetak | `completeOnboarding` → `onboardingCompletedAt` set, redirect `/dashboard` | P0 |
| T-ONB-08 | Nastavak gde si stao | izađi na pola pa se vrati → wizard otvara poslednji korak, podaci popunjeni | P1 |
| T-ONB-09 | Već onboardovan poseti `/onboarding` | redirect `/dashboard` | P2 |

---

## 👤 GRUPA 3 — Profil i mediji

### Profil
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-PROF-01 | Pregled tuđeg profila | hero, instrumenti, žanrovi, match-card (% poklapanja), tabovi | P1 |
| T-PROF-02 | Izmena svog profila | `/profil/izmeni` čuva; **bio min 10** (≠ onboarding 30!), ime 2–100, grad≥2 | P0 |
| T-PROF-03 | Dodaj/ukloni instrument | radi; bar 1 mora ostati | P1 |
| T-PROF-04 | Primarni instrument | zvezdica/oznaka; reflektuje se na profilu | P2 |
| T-PROF-05 | Žanrovi (min 1) | čuva | P1 |
| T-PROF-06 | Vidljivost: vlasnik vs posetilac | vlasnik vidi **skrivene** medije/recenzije, posetilac NE | P1 |
| T-PROF-07 | Kontakt info | telefon/IG/YT/web — vidljivi (po kodu) ulogovanima u tabu „Oprema & Kontakt" | P2 |
| T-PROF-08 | Banovan profil | `/profil/[id]` banovanog → **404** | P1 |

### Mediji (upload, transcode, upravljanje)
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-MED-01 | Avatar upload | jpg/png/webp, **max 2MB** → prikazan | P1 |
| T-MED-02 | Slika u showcase | **max 10MB**, **max 4 slike/korisnik** → READY odmah | P1 |
| T-MED-03 | Video upload + transcode | mp4/mov/webm…, **max 200MB**, **max 4 videa**, **max 60s** → `PROCESSING`→`READY`, UI se osveži (socket) | P1 |
| T-MED-04 | Video >60s | → `FAILED` „Video je duži od 60s", auto-nestaje posle ~5s | P1 |
| T-MED-05 | Prekoračen limit (5. video/slika) | greška „Dosegao si limit od 4…" | P1 |
| T-MED-06 | Prevelik fajl | greška „Maksimalna veličina: XMB" | P1 |
| T-MED-07 | Nepodržan format | greška „Dozvoljeni formati: …" | P2 |
| T-MED-08 | Rate limit uploada | >20 uploada/60s → 429 „Previše upload-a" | P2 |
| T-MED-09 | Featured medij | postavi/ukloni; samo jedan featured | P2 |
| T-MED-10 | Reorder (drag) | redosled se pamti | P2 |
| T-MED-11 | Brisanje medija | nestaje iz profila i editora | P1 |
| T-MED-12 | IDOR: brisanje/featuranje tuđeg medija | „Nemate dozvolu/Nevažeći medij" | P0 |

---

## 🔍 GRUPA 4 — Pretraga i matching

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-SRCH-01 | Otvaranje `/pretraga` | lista muzičara, FilterBar, tabovi Muzičari/Bendovi | P1 |
| T-SRCH-02 | Filter po žanru | sužava (some-match) | P1 |
| T-SRCH-03 | Filter po instrumentu | sužava | P1 |
| T-SRCH-04 | Filter po gradu | contains, case-insensitive | P1 |
| T-SRCH-05 | Filter po nivou iskustva | tačan enum match | P2 |
| T-SRCH-06 | Kombinacija filtera | AND logika | P1 |
| T-SRCH-07 | Text pretraga (q) | traži u bio / ime / naziv instrumenta | P1 |
| T-SRCH-08 | Sortiranje | „Najnoviji" (createdAt) vs „Relevantnost" (lastActiveAt) | P2 |
| T-SRCH-09 | Tab Bendovi | prikazuje bendove (samo sa ne-banovanim adminom) | P1 |
| T-SRCH-10 | Paginacija | **perPage 20** (max 50); strana > totalPages → prazno | P2 |
| T-SRCH-11 | Banovan se ne pojavljuje | nigde u rezultatima | P1 |
| T-SRCH-12 | Prazna pretraga | vraća sve po lastActiveAt, bez greške | P2 |
| T-SRCH-13 | Match % konzistentnost | isti par korisnika → isti skor; faktori (žanr 25, intent 20, lokacija 20, instrument 15, iskustvo 12, dostupnost 8) | P2 |
| T-SRCH-14 | Sačuvaj iz pretrage | toggle bookmark → pojavi se u `/sacuvano` | P1 |

---

## 🏠 GRUPA 5 — Dashboard & Sačuvano

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-DASH-01 | Prvi utisak | preporuke (do 6), nadolazeći događaji, moji bendovi, gradijent ime | P1 |
| T-DASH-02 | Klik na preporuku/bend/događaj | vodi na tačnu stranu | P1 |
| T-SAVE-01 | Lista sačuvanih | kartice sa „Pogledaj profil", sort najnoviji prvi | P1 |
| T-SAVE-02 | Ukloni iz sačuvanih | toggle → nestaje | P1 |
| T-SAVE-03 | Čuvanje sopstvenog profila | blokirano „Ne možeš sačuvati sopstveni profil" | P2 |
| T-SAVE-04 | ⚠️ Sačuvan pa banovan korisnik | vidi „Rizična područja" R-3 | P1 |

---

## 💬 GRUPA 6 — Poruke (+ realtime)

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-MSG-01 | Lista konverzacija | avatar, ime, preview poslednje, vreme; sort po lastMessageAt | P1 |
| T-MSG-02 | Prazno stanje | „Nema konverzacija" | P2 |
| T-MSG-03 | Otvori konverzaciju | poruke (30 po stranici), auto mark-as-read | P1 |
| T-MSG-04 | Slanje poruke | content 1–5000 → prikaže se, lastMessageAt update | P0 |
| T-MSG-05 | Realtime prijem (2 browser-a) | poruka stigne bez refresh-a (socket room) | P1 |
| T-MSG-06 | Pošalji sa profila (`?to=`) | auto-kreira/otvori konverzaciju, redirect na nju | P1 |
| T-MSG-07 | Poruka samom sebi | blokirano „Ne možeš pokrenuti razgovor sa samim sobom" | P2 |
| T-MSG-08 | Poruka banovanom | „Korisnik nije dostupan" | P1 |
| T-MSG-09 | Rate limit | >30 poruka/60s → „Previše poruka. Sačekajte minut" | P2 |
| T-MSG-10 | IDOR: slanje u tuđu konverzaciju | „Not a participant" | P0 |
| T-MSG-11 | Prazna poruka („   ") | blokirano (min 1) | P2 |

---

## 🎸 GRUPA 7 — Bendovi, pozivnice, članstvo

### Bend CRUD
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-BAND-01 | Lista mojih bendova | kartice sa ulogom (Admin/Član) | P1 |
| T-BAND-02 | Kreiranje (wizard 6 koraka) | ime≥2, **bio 10–2000**, grad≥2, godina 1950–tek., **≥1 žanr**; kreator postaje ADMIN; auto na detalj | P0 |
| T-BAND-03 | Bez žanra | „Izaberite bar jedan žanr" | P1 |
| T-BAND-04 | Instrument needs | dodaj instrument + hitnost (LOW/NORMAL/HIGH); duplikat instrumenta blokiran | P2 |
| T-BAND-05 | Detalj benda | baner, bio, žanrovi, članovi, „šta tražimo", linkovi | P1 |
| T-BAND-06 | Izmena (admin) | `/[id]/upravljanje` čuva | P1 |
| T-BAND-07 | Izmena/upravljanje bez admin prava | redirect na `/bend/[id]` | P0 |
| T-BAND-08 | Brisanje (admin) | potvrda imenom → bend i relacije obrisani, redirect `/bend` | P1 |
| T-BAND-09 | Brisanje kao ne-admin | „Nemate dozvolu" | P0 |

### Pozivnice i članovi
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-BAND-10 | Pozovi korisnika (admin) | InviteButton na tuđem profilu → izbor benda → status PENDING + notifikacija BAND_INVITE | P1 |
| T-BAND-11 | Pozovi već-člana | „Korisnik je već član benda" | P1 |
| T-BAND-12 | Dupla pozivnica | „Pozivnica je već poslata" | P1 |
| T-BAND-13 | Lista pozivnica | `/bend/pozivnice` prikazuje PENDING | P1 |
| T-BAND-14 | Prihvati pozivnicu | izbor instrumenta → postaje MEMBER, status ACCEPTED, notifikacija BAND_ACCEPTED pozivaču | P1 |
| T-BAND-15 | Odbij pozivnicu | status DECLINED, bez notifikacije | P1 |
| T-BAND-16 | Odgovor na već-odgovorenu | „Na ovu pozivnicu je već odgovoreno" | P2 |
| T-BAND-17 | Ukloni člana (admin) | nestaje; ne može se ukloniti drugi ADMIN ni sam sebe | P1 |
| T-BAND-18 | ⚠️ Prihvat bez izbora instrumenta | vidi „Rizična područja" R-4 | P2 |

---

## 📅 GRUPA 8 — Događaji & RSVP

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-EVT-01 | Lista događaja | samo budući (startsAt ≥ sada), filter grad/tip | P1 |
| T-EVT-02 | Kreiraj događaj | naslov 3–200, opis 10–5000, tip obavezan, grad≥2, startsAt obavezan; kreator auto-RSVP GOING | P0 |
| T-EVT-03 | Detalj događaja | info, RSVP dugmad, lista učesnika po statusu | P1 |
| T-EVT-04 | RSVP GOING/INTERESTED/NOT_GOING | upsert; kreator dobija notifikaciju EVENT_REMINDER (osim za sebe) | P1 |
| T-EVT-05 | Promena RSVP | broj učesnika tačan posle više izmena | P1 |
| T-EVT-06 | Brisanje (kreator) | briše RSVP-ove + event, redirect `/dogadjaji` | P1 |
| T-EVT-07 | Brisanje tuđeg | „Samo kreator može obrisati" / dugme se ne prikazuje | P0 |
| T-EVT-08 | Otkazan događaj — baner | prikazuje razlog otkazivanja | P2 |
| T-EVT-09 | ⚠️ RSVP na otkazan/prošli (direktan URL) | vidi „Rizična područja" R-1, R-2 | P1 |

---

## ⭐ GRUPA 9 — Recenzije

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-REV-01 | Ostavi recenziju | rating 1–5 (obavezno), tekst max 1000, kontekst max 200 → notifikacija REVIEW_RECEIVED | P1 |
| T-REV-02 | Recenzija sebe | blokirano „Ne možeš oceniti sebe" | P1 |
| T-REV-03 | Dupla recenzija | „Već si ocenio ovog korisnika" | P1 |
| T-REV-04 | Bez ocene (0 zvezda) | blokirano (rating min 1) | P2 |
| T-REV-05 | Skrivena recenzija (admin) | posetilac ne vidi, vlasnik vidi | P1 |

---

## 🚩 GRUPA 10 — Prijave (reports)

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-RPT-01 | Prijavi korisnika (USER) | razlog (SPAM/HARASSMENT/FAKE_PROFILE/INAPPROPRIATE/OTHER) + detalji max 2000 → „Prijava poslata" | P1 |
| T-RPT-02 | Prijavi mediju/recenziju/događaj | targetType MEDIA/REVIEW/EVENT | P1 |
| T-RPT-03 | Prijava sebe | „Ne možeš prijaviti sebe" | P1 |
| T-RPT-04 | Dupla PENDING prijava (isti target) | „Već si prijavio…" | P1 |
| T-RPT-05 | Prazan razlog | „Izaberi razlog prijave" | P2 |

---

## ⚙️ GRUPA 11 — Podešavanja naloga

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-SET-01 | Promena lozinke (happy) | tačna stara + nova (≥8/veliko/broj) → **auto-logout**, redirect `/prijava?razlog=password-changed`, security mejl | P0 |
| T-SET-02 | Pogrešna stara lozinka | „Trenutna lozinka nije tačna" | P1 |
| T-SET-03 | Nova ne odgovara potvrdi | client-side greška | P2 |
| T-SET-04 | Rate limit promene lozinke | >5/15min → „Previše pokušaja" | P2 |
| T-SET-05 | OAuth-only korisnik menja lozinku | „…koristi OAuth prijavu" | P2 |
| T-SET-06 | Promena email-a (zahtev) | novi email → confirm mejl na **novi** email; limit 3/10min | P1 |
| T-SET-07 | Email = trenutni / zauzet | „već tvoja adresa" / „već zauzet" | P1 |
| T-SET-08 | Potvrda novog email-a | klik linka → email promenjen, **auto-logout**, security mejl na **stari** email | P0 |
| T-SET-09 | Confirm istekao/zauzet u međuvremenu | „nije validan", pending podaci očišćeni | P1 |
| T-SET-10 | Toggle email notifikacije | stanje se pamti | P2 |
| T-SET-11 | Brisanje naloga (happy, **test nalog!**) | tačna lozinka → cascade brisanje svega (bendovi/poruke/recenzije/…), auto-logout | P0 |
| T-SET-12 | Brisanje — pogrešna lozinka | „Lozinka nije tačna" | P1 |
| T-SET-13 | Brisanje — OAuth-only | „…koristi OAuth prijavu" | P2 |
| T-SET-14 | Posle brisanja: stari sadržaj | profil 404, poruke/recenzije od tog korisnika uklonjene | P1 |

---

## 🎓 GRUPA 12 — Školska verifikacija

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-SCH-01 | Javna stranica škole | `/skola/supervoice` prikazuje verifikovane članove | P2 |
| T-SCH-02 | Nevalidan slug | 404 | P2 |
| T-SCH-03 | Verifikacioni kod (happy) | format `SV-XXXX…` → badge na profilu, notifikacija SCHOOL_VERIFIED | P1 |
| T-SCH-04 | Nevalidan/lowercase kod | „Nevažeći kod" | P2 |
| T-SCH-05 | Već iskorišćen kod | „Kod je već iskorišćen" | P2 |
| T-SCH-06 | Već verifikovan korisnik | „Već si verifikovan" | P2 |

---

## 🔔 GRUPA 13 — Notifikacije

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-NOT-01 | Zvono u navbar-u | broj nepročitanih | P2 |
| T-NOT-02 | Dropdown lista | poslednjih 50, sort DESC | P2 |
| T-NOT-03 | Realtime (band invite / nova poruka) | stiže bez refresh-a (socket `user:{id}`) | P1 |
| T-NOT-04 | Email za poruku/match | stiže ako je `emailNotifications=true` (HTML escapovan) | P2 |
| T-NOT-05 | Mark as read | nestaje badge; samo svoje notifikacije | P2 |
| T-NOT-06 | Tipovi triggera | REVIEW_RECEIVED, BAND_INVITE, BAND_ACCEPTED, EVENT_REMINDER, NEW_MESSAGE, SCHOOL_VERIFIED, ADMIN_WARNING, REPORT_REVIEWED | P2 |

---

## 🛡️ GRUPA 14 — Admin panel & moderacija

> Logovan kao admin. Non-admin na bilo koju `/admin/*` rutu = **404**.

### Dashboard & redovi
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-ADM-01 | Dashboard `/admin` | 4 kartice: pending prijave, banovani, akcije(24h), aktivni korisnici | P1 |
| T-ADM-02 | Red prijava `/admin/prijave` | filter status/targetType/reason + search (ime/email); ⚠️ limit 100, bez paginacije (R-5) | P1 |
| T-ADM-03 | Detalj prijave | preview targeta, broj drugih prijava, dugmad akcija | P1 |

### Akcije nad prijavom / korisnikom
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-ADM-04 | Upozori (warn) | razlog 5–2000 → Warning + warningCount++ + notif ADMIN_WARNING; ako reportId → report RESOLVED | P1 |
| T-ADM-05 | **Ban (cascade)** | razlog≥5 → bannedAt set, **tokenVersion++** (invalidira sesije), security mejl | P0 |
| T-ADM-06 | Ban cascade — bend sa drugim adminom | bend ostaje, drugi admin zadržava | P1 |
| T-ADM-07 | Ban cascade — bend bez drugog admina ali sa članom | najstariji član promovisan u ADMIN | P1 |
| T-ADM-08 | Ban cascade — bend samo sa banovanim | bend obrisan | P1 |
| T-ADM-09 | Ban cascade — događaji | svi njegovi budući događaji otkazani | P1 |
| T-ADM-10 | Ban cascade — pending pozivnice | obrisane (sent + received) | P2 |
| T-ADM-11 | Ban audit metadata | AdminAction BAN ima {bandsDeleted, bandsPromoted, eventsCanceled, invitesDeleted, reportId} | P2 |
| T-ADM-12 | Admin banuje sebe | „Ne možeš banovati sopstveni nalog" | P1 |
| T-ADM-13 | Unban | bannedAt=null, tokenVersion++, security mejl; korisnik može opet login | P1 |
| T-ADM-14 | Sakrij mediju | hiddenAt set, notif vlasniku; nestaje sa javnog profila | P1 |
| T-ADM-15 | Sakrij recenziju | hiddenAt set, notif autoru recenzije; nestaje | P1 |
| T-ADM-16 | Otkaži događaj | cancelledAt set, notif kreatoru; nestaje iz liste, baner na detalju | P1 |
| T-ADM-17 | Unhide/Restore | vraća medij/recenziju/događaj | P2 |
| T-ADM-18 | Reši prijavu (resolve) | status RESOLVED + notif reporteru (REPORT_REVIEWED) | P1 |
| T-ADM-19 | Odbij prijavu (dismiss) | status DISMISSED + notif reporteru | P1 |
| T-ADM-20 | Označi pregledano | status REVIEWED, **bez** notifikacije | P2 |
| T-ADM-21 | Idempotentna notif reportera | 2× resolve iste prijave → samo 1 notifikacija | P2 |

### Korisnici & audit
| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-ADM-22 | `/admin/korisnici` filteri | svi/aktivni/sa upozorenjem/banovani + search | P1 |
| T-ADM-23 | Detalj korisnika | tabovi: Akcije, Reports protiv, Podneo, Sakriven sadržaj, Audit | P1 |
| T-ADM-24 | Audit log `/admin/audit` | sve admin akcije (WARN/BAN/UNBAN/HIDE_*/CANCEL_EVENT/RESOLVE/DISMISS/MARK_REVIEWED), filter action/targetType | P1 |
| T-ADM-25 | Pristup akciji bez admin prava (direktan poziv) | server throw (requireAdmin) | P0 |

---

## 🔒 GRUPA 15 — Bezbednost & zloupotreba

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-SEC-01 | SQL injection u pretrazi/poljima | tretira se kao tekst (Prisma parametrizovan), bez greške | P0 |
| T-SEC-02 | XSS u bio/poruci/recenziji | renderuje se kao tekst, ne izvršava; email HTML escapovan | P0 |
| T-SEC-03 | IDOR — uređivanje tuđeg profila/benda/medija/poruke | odbijeno (vidi T-MED-12, T-MSG-10, T-BAND-07/09) | P0 |
| T-SEC-04 | Rate limit pregled | registracija 5/15m, resend 3/10m, reset 3/10m, password-check 5/15m, email-change 3/10m, poruke 30/60s, upload 20/60s | P1 |
| T-SEC-05 | Security event log | promena/reset lozinke, promena/zahtev email-a, brisanje naloga → upisani sa IP/User-Agent | P2 |
| T-SEC-06 | Sesija posle promene lozinke/email-a | invalidirana svuda (auto-logout) | P0 |

---

## ⚡ GRUPA 16 — Performanse & higijena

| ID | Test | Očekivano | P |
|----|------|-----------|---|
| T-PERF-01 | Console — 0 grešaka | tokom celog testa nema crvenih u Console | P1 |
| T-PERF-02 | Network — 0 neuspelih | nema 4xx/5xx (osim namernih testova) | P1 |
| T-PERF-03 | Dashboard load | učitava se brzo, bez layout shift-a | P2 |
| T-PERF-04 | Pretraga sa puno rezultata | paginacija radi, nema zamrzavanja | P2 |
| T-PERF-05 | 404 strane | nepostojeći profil/bend/događaj → uredan 404 | P2 |
| T-PERF-06 | Mobilni viewport | sidebar→bottom nav, sve grupe upotrebljive na telefonu | P1 |

---

## ⚠️ Rizična područja (sumnje iz analize koda — proveriti prioritetno)

> Mesta gde je analiza koda nanjušila moguće bagove ili nedostajuću zaštitu. Ako se potvrde, prijaviti.

| ID | Sumnja | Kako testirati | Očekivano (ako je ispravno) |
|----|--------|----------------|------------------------------|
| **R-1** | RSVP na **otkazan** događaj nije blokiran server-side | Otvori otkazan event preko direktnog URL-a, klikni RSVP | Treba odbiti ili sakriti dugmad |
| **R-2** | RSVP/pristup **prošlom** događaju preko direktnog URL-a | Otvori event čiji je startsAt u prošlosti | Treba jasno označiti „prošao" / blokirati RSVP |
| **R-3** | `/sacuvano` možda ne filtrira **banovane** | Sačuvaj korisnika pa ga (kao admin) banuj, vrati se na `/sacuvano` | Banovan ne bi trebalo da se prikazuje |
| **R-4** | Prihvat pozivnice **bez instrumenta** | Prihvati pozivnicu bez izbora instrumenta | Ili obavezno polje, ili svesno dozvoljeno |
| **R-5** | Admin redovi (prijave/korisnici 100, audit 200) **bez paginacije** | Napravi >100 prijava | Stavke preko limita ne smeju „nestati" tiho |
| **R-6** | Brisanje naloga — **konverzacije/participant** ostaci | Obriši nalog koji ima konverzacije | Druga strana ne sme videti „polomljenu" konverzaciju |
| **R-7** | Unread indikator poruka | Primi poruku, ne otvaraj konverzaciju | Treba da postoji vizuelni „nepročitano" znak (u kodu placeholder skriven) |
| **R-8** | `endsAt` pre `startsAt` / `startsAt` u prošlosti pri kreiranju događaja | Unesi takve datume | Validacija treba da spreči |
| **R-9** | Admin može da **unban-uje sam sebe** (nema self-check kao kod ban-a) | n/a (minoran) | Razmotriti da li je problem |

---

## 📊 Referenca validacija (brze vrednosti)

| Domen | Polje | Pravilo |
|-------|-------|---------|
| Lozinka | sva mesta | ≥8, bar 1 veliko slovo, bar 1 broj |
| Onboarding | bio | **≥30**, ≤2000 |
| Profil | bio | **≥10**, ≤2000 |
| Profil | ime | 2–100 |
| Profil/Onboarding | grad | ≥2 · instrumenti ≥1 · žanrovi ≥1 · lookingFor ≥1 |
| Godina rođenja | — | 1920 … (tekuća−5) |
| Bend | bio | 10–2000 · ime ≥2 · grad ≥2 · žanrovi ≥1 · godina 1950–tekuća |
| Događaj | naslov 3–200 · opis 10–5000 · grad ≥2 · maxAttendees ≥1 |
| Recenzija | rating 1–5 · tekst ≤1000 · kontekst ≤200 |
| Poruka | 1–5000 |
| Prijava | detalji ≤2000 |
| Admin razlog (warn/ban/hide/cancel) | 5–2000 |
| Mediji | avatar ≤2MB · slika ≤10MB (max 4) · video ≤200MB, ≤60s (max 4) |
| Pretraga | perPage 20 (max 50) · maxDistance 1–200 km |

### Rate limit tabela
| Akcija | Limit | Prozor | Anti-enumeration |
|--------|-------|--------|------------------|
| Registracija | 5 | 15 min | ne |
| Resend verifikacije | 3 | 10 min | da |
| Reset lozinke (zahtev) | 3 | 10 min | da |
| Promena lozinke / brisanje naloga | 5 | 15 min | ne |
| Promena email-a (zahtev) | 3 | 10 min | ne |
| Slanje poruka | 30 | 60 s | ne |
| Upload medija | 20 | 60 s | ne |

---

## ✅ Sažetak prioriteta (minimalni „smoke" set pre svakog deploy-a)

**P0 obavezno:** registracija→verifikacija→login→onboarding→logout · reset lozinke · ban/unban + invalidacija sesije · pristupna kontrola `/admin` (404) · IDOR (profil/bend/poruka/medij) · promena lozinke/email-a (auto-logout) · brisanje naloga (cascade) · XSS/SQLi · kreiranje benda/događaja/poruke happy path.

**P1 pre većih izmena:** sve glavne CRUD + dozvole + validacije + realtime poruke/notifikacije + admin moderacija (warn/ban-cascade/hide/cancel/resolve) + glass theme toggle (T-UI-14).

---

*Kraj v2.0. Kad se overi, `user-test-plan.md` (v1.0) se može arhivirati/obrisati.*
