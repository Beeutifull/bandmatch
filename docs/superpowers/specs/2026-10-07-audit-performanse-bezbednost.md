# Audit koda: performanse, bezbednost i kvalitet

**Datum:** 2026-10-07
**Grana sa popravkama:** `fix/security-perf-quick-wins` (lokalno, nije pushovana)
**Povezano:** [`2026-04-12-performance-optimization.md`](./2026-04-12-performance-optimization.md), [`2026-04-12-code-quality-refactor.md`](./2026-04-12-code-quality-refactor.md), [`2026-10-07-admin-panel-analiza.md`](./2026-10-07-admin-panel-analiza.md)

---

## 1. Kako je mereno

- Lokalni Postgres 16 u Dockeru, migracije i `pnpm seed`. Neon baza nije korišćena za testove.
- Produkcijski build (`next build`) i custom server na posebnom portu.
- Broj SQL upita po stranici: Postgres sa `log_statement = all`, brojanje izvršenih upita za jedan zahtev ulogovanog demo korisnika.
- Kašnjenje do Neon baze sa razvojne mašine: oko **45 ms po upitu** (Frankfurt). U produkciji zavisi od lokacije servera u odnosu na bazu.
- E2E: kompletan Playwright paket pre i posle izmena.

**Zaključak merenja:** veličina JS bundle-ova je umerena (zajednički deo 102 kB, najveća stranica 234 kB). Glavni trošak je **broj upita po stranici**. Prisma 7 bez `relationJoins` svaku relaciju u `include` učitava zasebnim upitom.

## 2. Šta je popravljeno na grani

### Bezbednost

| Problem | Ozbiljnost | Popravka |
|---|---|---|
| Promena avatara je mogla da obriše **tuđi fajl** sa diska. Napadač postavi tuđi video kao avatar, pa ga sledeća promena avatara obriše | Kritično | Strog format adrese avatara (samo `avatars/<uuid>.<ext>`), odbijanje fajla koji koristi drugi korisnik, brisanje samo fajla koji niko drugi ne koristi |
| Stranica za upravljanje bendom slala je **heš lozinke, email i interna polja** svih članova u HTML (potvrđeno na starom buildu) | Visoko | `select` samo javnih polja (id, ime, slika) za članove, kreatora benda i pošiljaoca pozivnice |
| Grana `trigger === "update"` u JWT callback-u mogla je da oživi **opozvanu sesiju** | Visoko | Grana uklonjena; aplikacija nigde ne poziva `update()` |
| Socket je prihvatao **opozvane sesije i banovane** korisnike | Visoko | Provera verzije tokena i bana pri povezivanju; prekid svih konekcija pri banu, promeni lozinke, promeni emaila i resetu lozinke |
| Događaj „kuca…“ mogao se poslati u **tuđi razgovor** | Nisko | Emituje se samo u sobu u koju je socket ušao |
| **Nema ograničenja pokušaja prijave** (brute force) | Visoko | 10 pokušaja po emailu i 30 po IP adresi u 15 minuta, poruka na stranici prijave |
| `createNotification` je bila **javna server akcija** bez provere | Srednje | Premeštena u interni modul `lib/notifications.ts` |
| Greška pri čuvanju profila vraćala je **Prisma detalje** klijentu | Nisko | Generička poruka; detalji ostaju u server logu |

### Performanse

| Problem | Popravka |
|---|---|
| Sesija se čitala iz baze 4–6 puta po stranici | `auth()` umotan u React `cache()`: jednom po renderu |
| Middleware je radio dodatni upit za admin proveru | Koristi `isAdmin` koji je JWT callback već osvežio u istom zahtevu |
| Brojanje nepročitanih poruka: 1 + N upita | Jedan SQL upit, deljen između badge-a i dashboarda |
| Slanje poruke: šest upita jedan za drugim, pa **čekanje email API-ja** pre nego što sagovornik vidi poruku | Socket emit odmah posle upisa, nezavisni upisi paralelno, email u pozadini |
| Preporuke su iste kandidate učitavale dvaput, sa celim redovima | Jedno učitavanje sa `select` samo potrebnih polja; ocene provereno identične |
| Početna strana: 3 upita na svaki hit, od kojih jedan nekorišćen | Statistika keširana 5 minuta, nekorišćeno brojanje gradova izbačeno |
| Naslov na početnoj stizao je nevidljiv do hidracije JS-a (lošiji LCP) | CSS animacija koja samo pomera tekst, bez skrivanja |
| Nedostajali indeksi za strane ključeve i sortiranje | Migracija sa 16 indeksa (samo `CREATE INDEX`) |

### Broj SQL upita po stranici

| Stranica | Pre | Posle |
|---|---|---|
| `/` | 4 | 0–1 |
| `/dashboard` | 46 | 37 |
| `/pretraga` | 21 | 17 |
| `/poruke` | 10 | 9 |
| `/poruke/[id]` | 15 | 12 |
| `/bend` | 10 | 8 |

Merenja imaju šum od ±1 upita zbog pozadinskog media worker-a. Ovo su brojevi za jedan render; uz to, svaki full load ranije je okidao i badge akcije sa svojim upitima.

### Verifikacija

- `tsc --noEmit` prolazi.
- E2E: **28/28 prolazi** i pre i posle izmena.
- Procenti poklapanja na dashboardu i u pretrazi identični pre i posle refaktora matchinga.
- Socket: važeća sesija se povezuje, posle povećanja verzije tokena odbija se, posle vraćanja ponovo se povezuje.
- Ograničenje prijave: 11. pogrešan pokušaj vraća kod `TooManyAttempts`.
- **Nije automatski testirano:** prekid postojećih socket konekcija pri banu i promena avatara sa tuđim URL-om. Regex je proveren ručno na primerima.

### Važno za deploy

Dockerfile pokreće `prisma migrate deploy` tokom build-a. **Deploy ove grane primenjuje novu migraciju sa indeksima na produkcijsku bazu.** Migracija samo dodaje indekse; na trenutnoj veličini tabela traje kratko.

## 2b. Drugi, nezavisni prolaz (isti dan)

Drugi agent je samo čitanjem koda proverio popravke iz sekcije 2 i tražio nove propuste.

**Popravke iz sekcije 2 su potvrđene kao ispravne.** Ispravke i dopune prvog dokumenta:
- Keširanje `auth()` važi za render stranice. Server akcije i route handleri i dalje rade po jedan upit za sesiju po pozivu, jer React `cache` tamo ne kešira.
- `createNotification` je verovatno bila manje izložena nego što je napisano, jer je nijedna klijentska komponenta nije uvozila. Popravka ostaje ispravna.
- Ograničenje prijave ima kompromise: napadač može na 15 minuta da zaključa tuđi email; iza Cloudflare-a bi korisnici delili IP adrese; mapa u memoriji nema gornju granicu. Bolje rešenje: brojati samo neuspele pokušaje, ključ email + IP, uz višu granicu samo po emailu.
- Migracija nije `CONCURRENTLY` i primenjuje se tokom `docker build`, pre nego što je build uspeo. Na ovoj veličini baze to je zanemarljivo, ali proces treba popraviti.

**Popravljeno odmah (grana `fix/security-perf-quick-wins`, potvrđeno na lokalnoj bazi):**

| Problem | Ozbiljnost | Popravka |
|---|---|---|
| Rezultati pretrage slali su u pregledač **telefon, društvene mreže i koordinate** svih muzičara, i one koje je vlasnik označio kao privatne | Visoko | Pretraga ne vraća kontakte ni koordinate; udaljenost zaokružena na km |
| Stranica profila slala je **privatne kontakte** u payload, a sakrivala ih tek u pregledaču | Visoko | Filtriranje na serveru; vlasnik i dalje vidi sve, ostali samo javne |
| `getPublicProfile` je verovao prosleđenom ID-u posmatrača | Srednje | Posmatrač se uzima iz sesije |
| Neiskorišćena akcija `saveMedia` + brisanje fajlova bez provere putanje: **brisanje proizvoljnog fajla** na serveru (latentno) | Kritično, latentno | `saveMedia` obrisana; brisanje prihvata samo `uuid.ext` unutar upload foldera |
| Obrisan nalog zadržavao je socket konekciju | Nisko | Prekid konekcija pri brisanju naloga |

**Novi nalazi koji ostaju:**
- **Disk DoS kroz upload:** limit broja videa se proverava pre strimovanja, pa paralelni zahtevi prolaze; audio i avatari nemaju limit ni čišćenje.
- **Nema security header-a:** CSP, zaštita od clickjacking-a, `nosniff`, HSTS. Fajlovi iz `/api/uploads` se serviraju bez `nosniff`.
- **Email i notifikacioni spam:** email za svaku poruku; recenzije, prijave, pozivnice i registracija bez limita po korisniku ili IP-u.
- **Polja bez maksimalne dužine** u zod šemama (ime, grad, telefon, opisi, nizovi žanrova i instrumenata).
- **Brisanje naloga je nepotpuno:** OAuth korisnici ne mogu da obrišu nalog; fajlovi ostaju na disku; brišu se i prijave protiv korisnika.
- **Admin stranice štiti samo layout i middleware;** treba `requireAdmin()` i u samim stranicama ili data funkcijama.
- Sitnije: middleware preskače proveru za svaku putanju sa tačkom; onboarding vraća poruke grešaka; nevalidni parametri pretrage i događaja daju 500; presence otkriva online status bilo kog korisnika; WebSocket bez provere `Origin`; razlika u odgovorima otkriva da li email postoji; HTML entiteti u naslovu notifikacionog emaila.
- Ostale javne server akcije bez provere sesije koje treba premestiti u `lib/`: `getBand`, `getEvents`, `getEventById`, `getUpcomingEventsInCity`, `getBandOpeningsInCity`, `getSchoolBySlug`, plus funkcije koje i dalje vraćaju cele User redove (`getSavedProfiles`, `getSchoolBySlug`, `getMyProfile`).

## 2c. Treći prolaz (grana `fix/security-pass-3`)

Treći nezavisni prolaz je potvrdio popravke iz 2b i našao nove probleme. Popravljeno i provereno na lokalnoj bazi:

| Problem | Ozbiljnost | Popravka | Provera |
|---|---|---|---|
| **Ranjive zavisnosti:** Next.js (kritičan RCE u optimizaciji slika, SSRF u server akcijama na custom serveru), next-auth (zaobilaženje provere sesije), sharp (libvips, libheif, librsvg), ws i socket.io (DoS pre autentikacije) | Kritično | Next 15.5.27, next-auth beta.32, sharp 0.35.5, socket.io 4.8.4; pnpm override-i za tranzitivne pakete | `pnpm audit --prod`: sa 78 (6 kritičnih) na 1; preostali je u Prisminim dev alatima |
| **Prijava sa tuđim sadržajem:** napadač prijavi žrtvu uz svoj snimak, admin banuje žrtvu | Visoko | Sadržaj mora pripadati prijavljenom korisniku; tip prijave se validira; 10 prijava na sat | Podmetnut zahtev odbijen, legitiman prihvaćen |
| **GPS lokacija u objavljenom videu** i sirov izvorni fajl dostupan dok se video obrađuje | Srednje | `-map_metadata -1` u ffmpeg-u; ostali vide samo obrađene medije | Probni video sa lokacijom: izlaz bez tagova |
| **Transkodovanje bez ograničenja** (lažno trajanje, 8K) | Visoko | Izlaz sečen na 3 min, 2 niti, prekid posle 15 min, odbija se rezolucija preko 4096 px | Kod i probni video |
| **Decompression bomb** u obradi slika | Srednje | `limitInputPixels` 40 MP | Kod |
| `getPublicProfile` vraćao ceo korisnički red i privatne kontakte | Srednje | Samo javna polja; filtriranje kontakata i lokacije u samoj funkciji | Tipovi + e2e |
| Limit prijave po IP-u zaobilazio se lažnim `X-Forwarded-For` | Srednje | Uzima se poslednja adresa (dodaje je proxy) | Kod |
| Audio upload bez potrošača (besplatan hosting), tip `constructor` rušio upload | Nisko | Audio uklonjen, provera preko `Object.hasOwn` | Kod |
| Analitika: korelisani upiti bez indeksa | Srednje (na skali) | Indeksi `message(sender_id)`, `message(conversation_id, sender_id)`, `message(created_at)`; keš 5 min; donja granica za registracije | Stranica proverena u Chrome-u |
| `?grad=a&grad=b` vraćao 500 | Nisko | Prihvata se samo string | Snimak ekrana |
| Socket: lažno ime u „kuca…“, neproveren tip payload-a | Nisko | Ime sa servera, provera tipova | e2e poruke |
| RSVP status se nije proveravao u runtime-u | Nisko | Provera vrednosti | Kod |

Ostaje iz trećeg prolaza: notifikacija pri svakoj promeni RSVP-a; ponovljene pozivnice u bend posle odbijanja; `/poruke?to=` pravi razgovor na GET zahtevu; neverifikovan nalog može unapred da zauzme tuđi email; ne postoji „napusti bend“, a brisanje naloga briše bendove sa ostalim članovima; `deepmerge-ts` u Prisminim dev alatima.

## 2d. Četvrti prolaz (grana `fix/security-pass-4`, 2026-10-08)

Dva nezavisna agenta: bezbednost (svaka server akcija i API ruta, uloge škola, socket) i performanse (broj upita po stranici, sintetičkih 50k korisnika i 400k poruka, simulirano kašnjenje Neon-a od 44 ms, veličina JS paketa). Sistem uloga i škola je prošao bez nalaza: osoblje ne vidi tuđu školu, uklanjanje osoblja važi odmah, tuđi kodovi se ne mogu opozvati.

| Problem | Ozbiljnost | Popravka | Provera |
|---|---|---|---|
| **Avatar zadržava EXIF i GPS** i servira se svakome; bajtovi nisu proveravani | Srednje-visoko | Avatar se ponovo enkoduje kroz sharp u WebP 512 px; fajl koji nije slika vraća 400 | JPEG sa GPS-om: izlaz bez EXIF-a; HTML kao `.jpg` odbijen |
| **Email za svaku poruku** (oko 43k emailova dnevno sa jednog naloga) | Srednje | Email samo za prvu nepročitanu notifikaciju u razgovoru, plafon 20 dnevno po primaocu; otvaranje razgovora gasi njegove notifikacije | 4 poruke: 1 email; posle čitanja: novi email |
| **`getSavedProfiles` vraćao cele User redove** (passwordHash, email, privatni telefon) kao server akcija | Srednje (latentno) | Premešteno u `lib/saved.ts` sa javnim poljima; `getMyProfile` sa `select` | `/sacuvano` radi, payload bez `passwordHash` |
| **Presence za sve:** svaki socket je dobijao listu svih online korisnika i mogao da pita za bilo koga | Nisko | Presence samo sagovornicima; `presence:get` proverava zajednički razgovor | Nepoznat korisnik dobija praznu listu i nijedan odgovor |
| Zakasneli „offline“ posle brzog ponovnog povezivanja | Nisko | Provera brojača posle upisa | Kod |
| `getEvents`, `getUpcomingEventsInCity`, `getBandOpeningsInCity` bez validacije i limita | Nisko | Tip i datum se proveravaju, limiti ograničeni, `take: 100` | `?type=BOGUS` i grad od 300 znakova: 200 |
| Onboarding akcije vraćale Prisma poruke klijentu | Nisko | Generička poruka | Kod |
| Dva koda istovremeno: P2002 umesto poruke | Nisko | Hvata se P2002 | Kod |
| **Prisma bez `relationJoins`:** jedan round trip po nivou relacije (stranica škole: 6 upita u nizu) | Visoko (performanse) | `relationJoins` uključen | Benchmark agenta: 294 → 51 ms za upit škole; svih 32 e2e prolazi |
| **Middleware upit za onboarding** na svakom zahtevu (i prefetch) | Srednje | Status ide u isti upit koji jwt callback već radi | Nedovršen onboarding: 307 na `/onboarding`; završen: 200 |
| **`/admin/skole/[id]` bez limita polaznika:** 35,7 MB HTML-a za 15k polaznika | Visoko (na skali) | 100 najnovijih, tačan broj preko `count`, pretraga po imenu, indeks `school_verification(school_id, verified_at DESC)` | 155 polaznika: pločica 155, lista 100, pretraga radi (Chrome, desktop i telefon) |
| **Geo pretraga učitavala celu tabelu**, a akciju može da pozove svako | Srednje | Pravougaonik oko tačke u SQL-u, najviše 1000 redova, validne koordinate | Kod |
| Vremenska zona: kontejner u UTC pomerao događaje za 1–2 h (unos i prikaz) | Srednje (tačnost) | `ENV TZ=Europe/Belgrade` u Dockerfile-u | Kod |
| Lista razgovora i sačuvanih bez limita | Nisko | `take: 100` i `take: 200` | e2e |

Ostaje iz četvrtog prolaza:
- Brojač nepročitanih poruka montiran je tri puta (sidebar, donja traka, inbox), a Next server akcije izvršava jednu po jednu: 4–5 POST zahteva po učitavanju dashboarda. Treba jedan provider u layout-u.
- Prefetch linkova u sidebar-u: oko 13 RSC zahteva po učitavanju; `prefetch={false}` ili `loading.tsx`.
- framer-motion (43 kB gzip) na dashboard-u samo zbog jednog banera u `inbox-strip.tsx`.
- Sakriveni (moderisani) mediji se i dalje serviraju na svom URL-u.
- Osoblje deaktivirane škole i dalje vidi polaznike i može da ukida verifikacije (možda namerno).
- Drugi pg pool u `custom-server.ts` duplira konekcije ka Neon-u.
- Analitički upiti na 50k korisnika: 167 ms i 464 ms, pokriveni kešom od 5 minuta.

## 3. Šta ostaje (poređano po prioritetu)

### Visok prioritet

1. ~~Školska verifikacija prihvata izmišljene kodove.~~ Rešeno u grani `feat/school-management`.
2. **Fajlovi se čuvaju na disku kontejnera** (`uploads/`). Bez trajnog volumena gube se pri svakom redeploy-u; horizontalno skaliranje nije moguće. Kratkoročno: volume. Srednjoročno: R2 ili S3 sa CDN-om.
3. **Runtime koristi `DIRECT_URL`** umesto Neon poolera, a postoje tri nezavisna pg pool-a po instanci (do 30 konekcija). Treba jedan klijent na pooled URL-u, `DIRECT_URL` samo za migracije.
4. **Media worker polluje bazu na svakih 5 s**, pa Neon compute nikad ne ide u autosuspend. Treba okidanje posle upload-a i ređi fallback poll.
5. ~~`relationJoins`~~ uključen u četvrtom prolazu.

### Srednji prioritet

- Upload ruta učitava ceo fajl u RAM pre provere veličine.
- Stari statički ffmpeg (oko 2018) bez `-protocol_whitelist` obrađuje nepouzdan ulaz.
- Sakriveni medij i fajlovi obrisanog naloga i dalje se serviraju na svom URL-u.
- Promena emaila ne traži lozinku; tokeni za verifikaciju i reset čuvaju se kao čist tekst.
- `maxAttendees` na događaju se nigde ne proverava.
- Server akcije bacaju greške sa porukama za korisnika, a Next ih u produkciji zamenjuje generičkim tekstom.
- Pretraga: `ILIKE '%x%'` po gradu ne koristi indeks (treba `pg_trgm` ili normalizovan grad).

### Frontend

- Hero video od 3,9 MB i četiri portretna videa od ukupno 2,8 MB učitavaju se odmah, i na mobilnom.
- Ceo landing je klijentski sa framer-motion; može u server komponente sa malim klijentskim ostrvima.
- Galerija koristi slike od 1600 px u ćelijama od oko 200 px, bez lazy učitavanja.
- Nema nijednog `loading.tsx`, pa navigacija nema povratnu informaciju.
- Zvono za notifikacije i brojač poruka montirani su dvaput (desktop i mobilni), pa se akcije pozivaju duplo.
- `backdrop-blur-xl` na desetinama kartica opterećuje GPU na slabijim telefonima.
- Framer animacije ignorišu `prefers-reduced-motion`.

### Kvalitet koda

- Nema unit testova; `lib/matching.ts` je čista logika i lako se pokriva Vitest-om.
- Fajlovi preko 400 linija: `musician-form.tsx` (947), `profile-tabs.tsx` (541), `band-form.tsx` (538), `media-showcase-editor.tsx` (506), `matching.ts`.
- `getMatchesForMusician` u `lib/matching.ts` je mrtav kod.
- Lint: 2 postojeće greške (e2e fixture i `any` u seed-u) i upozorenja.

## 4. Napomena o okruženju

Lokalni `apps/web/.env` pokazuje na Neon bazu koja sadrži demo naloge i prave gmail naloge, što liči na produkcijsku bazu. Tokom ovog audita produkcijski build je kratko pokrenut sa tom konfiguracijom (pre nego što je to uočeno). Pri startu server radi idempotentno obezbeđivanje kataloga i čišćenje media poslova:
- zaglavljeni PROCESSING poslovi stariji od 20 min postaju FAILED;
- FAILED redovi stariji od 1 min se brišu;
- worker može da preuzme posao u obradi čiji fajl lokalno ne postoji.

Isto se dešava pri svakom startu produkcijskog servera. Stanje media tabele na Neon-u nije provereno. **Preporuka:** lokalni razvoj na zasebnoj Neon grani ili lokalnom Postgresu, a produkcijski URL samo u okruženju za deploy.
