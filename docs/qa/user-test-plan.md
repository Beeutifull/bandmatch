# BandMatch — Plan ručnog testiranja

> Ovaj dokument je kompletan spisak testova koje treba proći da bi se potvrdilo da aplikacija radi bez greške.
> Svaki test ima jedinstven ID, korake, očekivani rezultat i checkbox za označavanje prolaza.

**Verzija:** 1.0
**Datum:** 2026-04-14
**Ukupan broj testova:** ~95

---

## 📋 Kako koristiti ovaj dokument

1. Prati testove redom (grupa po grupa) — neki zavise od prethodnih.
2. Za svaki test proveri **Očekivano** ponašanje.
3. Označi:
   - ☑️ **Prošlo** — sve radi kao što treba
   - ❌ **Palo** — nešto ne radi. Upiši šta se desilo u **Beleška**.
4. Na kraju svake grupe zapiši koliko je prošlo/palo.

---

## 🛠️ Priprema okruženja (jednom)

### P-1: Dev server podignut
```bash
cd ~/bandmatch/apps/web
pnpm dev
```
Očekivano: server na `http://localhost:3000`, u konzoli `✓ Ready on http://localhost:3000`.

### P-2: Baza seedovana
```bash
cd ~/bandmatch/apps/web
pnpm prisma db seed
```
Očekivano: 15 muzičara, 5 bendova, 20 žanrova, 22 instrumenta, 1 škola (SuperVoice).

### P-3: Chrome/Safari/Firefox otvoren
Preporuka: **Chrome sa otvorenim DevTools konzolom** (F12) tokom celog testa — pratiš da li se pojavljuju greške u `Console` tab-u i `Network` tab-u (crvene linije).

---

## 🔑 Test nalozi

Svi demo nalozi imaju lozinku **`Demo123!`**:

| Email | Ime | Grad | Uloga |
|---|---|---|---|
| `demo1@bandmatch.test` | Milica Petrović (Vokal) | Beograd | Član benda Zvučni Talasi |
| `demo2@bandmatch.test` | Nikola Jovanović (Vokal) | Novi Sad | Član benda Zvučni Talasi |
| `demo3@bandmatch.test` | Ana Đorđević (Vokal) | Beograd | — |
| `demo4@bandmatch.test` | Stefan Milosavljević (Gitara) | Niš | — |
| `demo15@bandmatch.test` | Vuk Popović (Produkcija) | Beograd | ADMIN Zvučni Talasi |

Detaljne dozvole: Vuk je admin Zvučni Talasi; ostali demo user-i su članovi ili slobodni.

---

# 🔐 AUTH (Registracija, Prijava, Reset)

### T-AUTH-01: Landing stranica (neprijavljen)
**Preduslov:** Nisi prijavljen (incognito ili logout).
**Koraci:**
1. Otvori `http://localhost:3000/`
**Očekivano:** Prikazana landing stranica sa naslovom "Pronađi muzičare. Napravi bend. Zasviraj.", dugmad "Registruj se besplatno" i "Pretraži muzičare". Brojevi: 15 muzičara, 5 bendova, 1 škola. Istaknuti muzičari sekcija. Nema crvenih grešaka u konzoli.
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-02: Prijava sa tačnim podacima
**Preduslov:** Nisi prijavljen.
**Koraci:**
1. Klik "Prijavi se" / otidi na `/prijava`
2. Email: `demo1@bandmatch.test`
3. Lozinka: `Demo123!`
4. Klik "Prijavi se"
**Očekivano:** Redirekt na `/dashboard`, pokazuje "Dobrodošao, Milica Petrović! 👋".
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-03: Prijava sa pogrešnom lozinkom
**Preduslov:** Odjavljen.
**Koraci:**
1. `/prijava` → `demo1@bandmatch.test` + `WrongPass123!` → Prijavi se
**Očekivano:** Crvena poruka o grešci (npr. "Pogrešan email ili lozinka"), ostaješ na stranici, nije redirekton.
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-04: Prijava sa neverifikovanim nalogom
**Preduslov:** Kreiraj test nalog preko registracije (T-AUTH-08), NE klikni verify link.
**Koraci:**
1. Pokušaj prijavu sa tim nalogom
**Očekivano:** Amber banner "Email nije potvrđen. Proveri sanduče ili pošalji novi link." sa linkom na `/proveri-email`.
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-05: Odjava
**Preduslov:** Prijavljen.
**Koraci:**
1. Klik na avatar u gornjem desnom uglu (slovo M)
2. Klik "Odjavi se"
**Očekivano:** Redirekt na `/` ili `/prijava`, avatar nestaje, pojavljuju se linkovi "Prijava" / "Registracija".
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-06: Zaštita ruta (neprijavljen → dashboard)
**Preduslov:** Odjavljen.
**Koraci:**
1. Otvori URL `http://localhost:3000/dashboard`
**Očekivano:** Automatski redirekt na `/prijava?callbackUrl=%2Fdashboard`.
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-07: Redirect posle prijave (callbackUrl)
**Preduslov:** Odjavljen.
**Koraci:**
1. Otidi na `/dashboard` (redirekt na `/prijava?callbackUrl=%2Fdashboard`)
2. Uloguj se kao demo1
**Očekivano:** Posle prijave ide direktno na `/dashboard` (ne na default).
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-08: Registracija novog naloga
**Preduslov:** Odjavljen.
**Koraci:**
1. `/registracija`
2. Ime: `Test Korisnik`
3. Email: `test-manual-01@bandmatch.test`
4. Lozinka: `Test123!`
5. Klik "Registruj se"
**Očekivano:** Redirekt na `/proveri-email?email=test-manual-01%40bandmatch.test`. Poruka "Poslali smo link za potvrdu...". Resend šalje email (proveri Resend dashboard ili skriptu u sledećem testu).
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-09: Registracija sa postojećim emailom
**Preduslov:** Odjavljen.
**Koraci:**
1. `/registracija` → `Test` / `demo1@bandmatch.test` / `Test123!` → Registruj se
**Očekivano:** Greška "Email već postoji" ili slično. Nije kreiran novi nalog.
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-10: Registracija sa slabom lozinkom
**Preduslov:** Odjavljen.
**Koraci:**
1. `/registracija` → `Test` / `noviemail@test.com` / `123` → Registruj se
**Očekivano:** Greška "Min 8 karaktera, veliko slovo i broj".
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-11: Email verifikacija (validan token)
**Preduslov:** Kreiraj nalog preko T-AUTH-08.
**Koraci:**
1. Dobaviti token iz baze:
```bash
cd apps/web && pnpm exec tsx -e "
import {PrismaClient} from '@prisma/client';
import {PrismaNeon} from '@prisma/adapter-neon';
import 'dotenv/config';
const p=new PrismaClient({adapter:new PrismaNeon({connectionString:process.env.DIRECT_URL})});
console.log((await p.verificationToken.findFirst({where:{identifier:'verify:test-manual-01@bandmatch.test'}})).token);
await p.\$disconnect();
"
```
2. Otvori `http://localhost:3000/verifikuj-email/<token>`
**Očekivano:** "Email potvrđen!" + dugme "Prijavi se".
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-12: Email verifikacija (nevalidan token)
**Koraci:**
1. Otvori `/verifikuj-email/abc123nevalidan`
**Očekivano:** Error card "Link nije validan" ili slično.
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-13: Forgot password — zahtev
**Preduslov:** Odjavljen.
**Koraci:**
1. `/prijava` → "Zaboravljena lozinka?"
2. Email: `demo1@bandmatch.test`
3. Klik "Pošalji link za reset"
**Očekivano:** Poruka "Ako postoji nalog, link je poslat". Email se pojavi u Resend log-u.
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-14: Forgot password — reset
**Preduslov:** Završen T-AUTH-13, imaš reset token iz baze:
```bash
# Isti script kao T-AUTH-11, ali identifier='reset:demo1@bandmatch.test'
```
**Koraci:**
1. Otvori `/nova-lozinka/<token>`
2. Unesi novu lozinku 2× (npr. `NovaLoza123!`)
3. Klik "Sačuvaj"
**Očekivano:** Redirekt na `/prijava?razlog=password-changed` + amber banner "Lozinka je promenjena".
**Važno:** Posle testa vrati na `Demo123!` preko `/podesavanja`.
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-15: Forgot password — istekao token
**Preduslov:** Token istekao (>60 min star ili već iskorišćen).
**Koraci:**
1. Otvori `/nova-lozinka/<expired-token>`
**Očekivano:** "Link nije validan" error + dugme "Zatraži novi link".
☐ Prošlo ☐ Palo — Beleška:

### T-AUTH-16: Prijava redirect ako si već ulogovan
**Preduslov:** Prijavljen.
**Koraci:**
1. Otvori `/prijava`
**Očekivano (poznat UX issue):** Trenutno POKAZUJE login formu iako si logovan. Očekivani ispravan flow bio bi automatski redirekt na `/dashboard`. Upisati kao BUG.
☐ Prošlo ☐ Palo — Beleška:

---

# 👤 PROFIL (kreiranje, pregled, izmena)

### T-PROFILE-01: Pregled tuđeg profila
**Preduslov:** Prijavljen kao `demo1`.
**Koraci:**
1. `/pretraga` → klik na Nikolu Jovanovića (demo2)
**Očekivano:** Prikazana cela stranica profila: ime, grad, instrument, žanrovi, bio, dugmad "Pošalji poruku" + srce (Sačuvaj) + flag (Prijavi) + "Pozovi u bend" (ako si ti admin benda).
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-02: Izmena sopstvenog profila
**Preduslov:** Prijavljen kao `demo1`.
**Koraci:**
1. `/profil/izmeni`
2. Izmeni Bio (dodaj nešto, npr. " TEST" na kraj)
3. Izmeni grad na "Niš" pa nazad na "Beograd"
4. Skroluj na dno → "Sačuvaj profil"
**Očekivano:** Toast "Profil sačuvan", promene ostaju posle reload-a.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-03: Dodavanje instrumenta
**Preduslov:** `/profil/izmeni` otvoren.
**Koraci:**
1. U sekciji "Instrumenti" izaberi "Klavir" iz dropdown-a, nivo "Srednji nivo"
2. Klik "Dodaj"
3. Sačuvaj profil
**Očekivano:** Klavir se pojavi u listi. Posle reload-a ostaje.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-04: Uklanjanje instrumenta
**Koraci:**
1. U sekciji "Instrumenti" klikni X pored Klavira (dodatog u prethodnom testu)
2. Sačuvaj
**Očekivano:** Klavir nestaje. Vokal (primarni) ostaje.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-05: Označavanje primarnog instrumenta
**Koraci:**
1. Dodaj 2 instrumenta (npr. Vokal + Klavir)
2. Klikni na Klavir u listi dodatih
**Očekivano:** Klavir dobija * (primarni), Vokal postaje nekorišćeni primarni. Sačuvaj i proveri.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-06: Biranje žanrova
**Koraci:**
1. U sekciji "Žanrovi" klikni na "Jazz" + "Soul" + "R&B" (3 žanra)
2. Sačuvaj
**Očekivano:** Brojač "Izabrano: 3" ažuriran. Po reload-u ostaje selekcija.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-07: Upload profilne slike
**Preduslov:** `/profil/izmeni`, imaš PNG/JPG sliku na diskus.
**Koraci:**
1. U sekciji "📸 Profilna slika" klikni na dropzone
2. Izaberi sliku (max 5MB, image/jpeg|png|webp)
3. Sačekaj upload
**Očekivano:** Slika se pojavi u avataru, toast "Uspešno". Posle reload-a avatar u navbar-u menja na slovo → sliku.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-08: Upload slike u showcase
**Preduslov:** `/profil/izmeni`, JPG/PNG ≤5MB.
**Koraci:**
1. U sekciji "Slike" klik "Dodaj sliku"
2. Izaberi fajl
**Očekivano:** Brojač "1 / 4 slika", toast "Upload uspešan", slika prikazana sa drag/featured/delete dugmadima.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-09: Upload video-a + transcode
**Preduslov:** `/profil/izmeni`, MP4 video ≤200MB ≤60s.
**Koraci:**
1. U sekciji "Video showcase" klik "Dodaj video"
2. Izaberi fajl
3. Sačekaj 10-30s (worker transcoder)
**Očekivano:** Toast "Video se obrađuje...", brojač "1 / 3 videa". Posle obrade prikaže se thumbnail + trajanje (npr. "5s"). Posle reload-a vidiš kompletnu karticu sa "Postavi kao featured" + "Obriši medij".
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-10: Postavljanje video-a kao featured
**Preduslov:** Završen T-PROFILE-09, video je READY.
**Koraci:**
1. Hover nad videom → klik zvezda (Postavi kao featured)
**Očekivano:** Žuta zvezda + ring oko videa, badge "Featured" prikazan.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-11: Brisanje medija
**Koraci:**
1. Hover nad slikom → klik kanta → potvrdi alert
**Očekivano:** Slika nestaje iz UI-a ODMAH (ne treba reload). Brojač smanjen.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-12: Drag-reorder slika
**Preduslov:** 2+ slike u showcase-u.
**Koraci:**
1. Drag handle na 1. slici → povuci na 2. poziciju
**Očekivano:** Redosled menja, persist posle reload-a.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-13: Linkovi i socijalne mreže
**Koraci:**
1. `/profil/izmeni` → Linkovi
2. Website: `https://example.com`
3. Instagram handle: `milicap`
4. YouTube URL: `https://youtube.com/c/test`
5. Telefon: `+381601234567`
6. Sačuvaj
**Očekivano:** Posle reload-a sve polje ostaju. Na `/profil/[id]` javno vidiš linkove.
☐ Prošlo ☐ Palo — Beleška:

### T-PROFILE-14: Pregled sopstvenog profila (javna strana)
**Koraci:**
1. Klik na vlastito ime u navbar dropdown-u ILI `/profil/<svoj-id>`
**Očekivano:** Vidiš profil iz ugla posetioca: bio, media, reviews. NEMA dugmad "Sačuvaj" / "Prijavi" / "Pozovi u bend" na vlastitom profilu.
☐ Prošlo ☐ Palo — Beleška:

---

# 🔍 PRETRAGA

### T-SEARCH-01: Otvaranje pretrage
**Preduslov:** Prijavljen.
**Koraci:**
1. Navbar "Pretraga" ili `/pretraga`
**Očekivano:** Prikazano 15 muzičara u kartičnom prikazu, filteri iznad (grad/instrument/nivo/sortiranje + žanrovi), tab-ovi "Muzicari" / "Bendovi".
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-02: Filter po žanru
**Koraci:**
1. Klik na "Jazz" badge
**Očekivano:** Broj rezultata smanjen (očekuje se ~5), URL query param `?genres=<id>`. Lista prikazuje samo Jazz muzičare.
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-03: Filter po instrumentu
**Koraci:**
1. Očisti prethodne filtere
2. Dropdown "INSTRUMENT" → "Vokal"
**Očekivano:** Lista se ažurira, prikazuje samo vokale (očekuje se ~4 muzičara).
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-04: Filter po gradu
**Koraci:**
1. Text input "GRAD" → unesi "Beograd"
2. Enter ili klik van
**Očekivano:** Prikazuje samo muzičare iz Beograda (očekuje se ~8).
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-05: Kombinacija filtera
**Koraci:**
1. Žanr "Rock" + grad "Novi Sad" + instrument "Bas gitara"
**Očekivano:** Prikazuje korisnike koji matchuju SVA tri filtera (Luka Ilić).
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-06: Sortiranje
**Koraci:**
1. Dropdown "SORTIRANJE" → "Najnoviji"
**Očekivano:** Lista ažurirana, najskorije registrovani prvi.
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-07: Text pretraga
**Koraci:**
1. Input "Ime, instrument, bio..." → unesi "Milica"
2. Enter
**Očekivano:** Prikazuje samo Milicu Petrović (ili sve sa imenom/bio koji sadrže "Milica").
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-08: Tab "Bendovi"
**Koraci:**
1. Očisti sve filtere
2. Klik "Bendovi" tab
**Očekivano:** Prikazano 5 bendova (Zvučni Talasi, itd.).
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-09: Paginacija (ako ima 20+)
**Preduslov:** Dovoljno rezultata za 2+ stranice (trenutno 15, neće biti). Preskoči ako < 20.
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-10: Sačuvaj iz pretrage
**Koraci:**
1. Klik na srce (Sačuvaj) na kartici Vuka Popovića
**Očekivano:** Srce se ofarba crveno, toast (ako ima). Odi na `/sacuvano` — Vuk je tu.
☐ Prošlo ☐ Palo — Beleška:

### T-SEARCH-11: Ukloni iz sačuvanih (direktno iz /sacuvano)
**Koraci:**
1. `/sacuvano` → klik srce na Vuku (isto dugme)
**Očekivano:** Vuk nestaje sa liste.
☐ Prošlo ☐ Palo — Beleška:

---

# 🏠 DASHBOARD

### T-DASH-01: Prvi utisak
**Preduslov:** Prijavljen kao demo1.
**Koraci:**
1. `/dashboard`
**Očekivano:** Naslov "Dobrodošao, Milica Petrović! 👋". Pokazuje:
- 5 novih match-ova, X nepročitanih poruka
- Stat kartice: Preporuke (5+5 novih), Poruke (0), Pregledi profila (-- uskoro), U tvom gradu (4+4 novih)
- Sekcija "Preporučeno za tebe" — 5 muzičarskih kartica sa match % (63, 63, 50, 38, 18)
- Sekcija "Moji bendovi" — Zvučni Talasi
- Sekcija "Novo u tvom gradu (Beograd)" — 4 kartice
☐ Prošlo ☐ Palo — Beleška:

### T-DASH-02: Klik na preporuku
**Koraci:**
1. Klik na Ivanu Marković kartu (63%)
**Očekivano:** Otvori se njen profil `/profil/<id>`.
☐ Prošlo ☐ Palo — Beleška:

### T-DASH-03: Klik na bend
**Koraci:**
1. Dashboard → "Moji bendovi" → klik na Zvučni Talasi
**Očekivano:** `/bend/<id>` otvara se.
☐ Prošlo ☐ Palo — Beleška:

### T-DASH-04: Hint za dopunu profila
**Preduslov:** Login kao user bez media (npr. demo3 ili novi test).
**Koraci:**
1. `/dashboard`
**Očekivano:** Vidiš hint "Tvoj profil nema medijski sadržaj..." sa linkom "Dopuni profil →".
☐ Prošlo ☐ Palo — Beleška:

---

# 💬 PORUKE

### T-MSG-01: Lista konverzacija
**Preduslov:** Prijavljen, imaš bar 1 konverzaciju (iz prethodnih testova).
**Koraci:**
1. `/poruke`
**Očekivano:** Levo sidebar lista konverzacija sa avatarima i imenima drugog korisnika.
☐ Prošlo ☐ Palo — Beleška:

### T-MSG-02: Prazno stanje (novi user)
**Preduslov:** Prijavljen kao user bez razgovora (npr. demo3).
**Koraci:**
1. `/poruke`
**Očekivano:** Poruka "Nema konverzacija" ili empty state.
☐ Prošlo ☐ Palo — Beleška:

### T-MSG-03: Otvaranje konverzacije
**Koraci:**
1. Klik na konverzaciju
**Očekivano:** Desno chat prozor, hamburger avatar + ime, history poruka, input za pisanje na dnu.
☐ Prošlo ☐ Palo — Beleška:

### T-MSG-04: Slanje poruke
**Koraci:**
1. U input-u unesi "Test poruka ABC"
2. Enter (ili klik Send ikonu)
**Očekivano:** Poruka se pojavi u chat-u ODMAH sa tvoje strane. Input očišćen. Timestamp prikazan.
☐ Prošlo ☐ Palo — Beleška:

### T-MSG-05: Realtime prijem (2 browser-a)
**Preduslov:** Otvori 2 browser prozora/taba — jedan kao demo1, drugi kao demo2.
**Koraci:**
1. Demo1 šalje poruku demo2
2. U demo2 prozoru sa istim chat-om otvorenim
**Očekivano:** Demo2 vidi novu poruku bez reload-a (Socket.io realtime). Badge na "Poruke" u navbar-u se ažurira.
☐ Prošlo ☐ Palo — Beleška:

### T-MSG-06: Pošalji poruku sa profila
**Preduslov:** Otvoren tudji profil (npr. Nikola).
**Koraci:**
1. Klik "Pošalji poruku" dugme
**Očekivano:** Otvara se chat sa tim korisnikom (postojećim ili novim).
☐ Prošlo ☐ Palo — Beleška:

### T-MSG-07: Rate limit (stress test)
**Koraci:**
1. Pošalji 35 poruka u toku 60s
**Očekivano:** Posle ~30 poruka toast "Previše poruka, pokušaj kasnije" (rate limit 30/60s).
☐ Prošlo ☐ Palo — Beleška:

---

# 🎭 BENDOVI

### T-BAND-01: Lista mojih bendova
**Preduslov:** Prijavljen kao demo1.
**Koraci:**
1. `/bend`
**Očekivano:** Prikazano "Zvučni Talasi" sa badge "Clan" (ili Admin ako si demo15). Dugme "Kreiraj bend" vidljivo.
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-02: Javni band profil
**Koraci:**
1. Klik na Zvučni Talasi → `/bend/<id>`
**Očekivano:** Vidljivo: ime, grad, godina osnivanja, žanrovi, bio, lista članova sa ulogama (Admin/Clan), sekcija "Šta tražimo" (instrumenti koji nedostaju).
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-03: Kreiranje benda — wizard
**Preduslov:** Prijavljen sa popunjenim profilom.
**Koraci:**
1. `/bend/novi`
2. **Korak 1:** Ime "Test Bend QA", Bio "Test bend", Grad "Beograd", Godina 2025 → Dalje
3. **Korak 2:** Izaberi žanr "Rock" → Dalje
4. **Korak 3:** Dodaj "Šta tražimo" — npr. Klavir (Normalno) → Dalje
5. **Korak 4:** Proba 2x nedeljno, Has Gigs no, Repertoire text → Dalje
6. **Korak 5:** Media (opciono) → Dalje
7. **Korak 6:** Linkovi (opciono) → Kreiraj
**Očekivano:** Redirekt na `/bend/<id>` novog benda, ti si ADMIN.
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-04: Validacija — ime prekratko
**Koraci:**
1. `/bend/novi` → Ime "A" → Dalje
**Očekivano:** Inline greška "Ime benda mora imati bar 2 karaktera".
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-05: Upravljaj bendom (admin)
**Preduslov:** Prijavljen kao admin (demo15 za Zvučni Talasi ILI tvoj novi test bend iz T-BAND-03).
**Koraci:**
1. `/bend/<id>/upravljanje`
**Očekivano:** Vidljiv edit forma + lista članova sa "Ukloni" dugmadima + pending pozivnice.
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-06: Upravljaj pokušaj bez admin prava
**Preduslov:** Prijavljen kao non-admin (demo1 je member Zvučnih Talasa).
**Koraci:**
1. `/bend/cmnxq5nou002u5z5l0t5vw78z/upravljanje`
**Očekivano:** Redirekt na javni profil `/bend/<id>` (bez upravljanja).
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-07: Pozovi korisnika u bend
**Preduslov:** Prijavljen kao demo15 (admin).
**Koraci:**
1. Otidi na profil korisnika koji nije član (npr. demo3 Ana Đorđević)
2. Klik "Pozovi u bend"
3. Dropdown → izaberi bend
**Očekivano:** Toast "Pozivnica je poslata!". Nema greške.
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-08: Pozovi korisnika koji je već član
**Koraci:**
1. Kao admin, otidi na profil demo1 (koji je MEMBER Zvučnih Talasa)
2. Klik "Pozovi u bend" → Zvučni Talasi
**Očekivano:** Toast "Korisnik je već član benda." (server validira).
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-09: Primanje pozivnice
**Preduslov:** demo3 je dobio pozivnicu (iz T-BAND-07).
**Koraci:**
1. Login kao demo3 (Ana)
2. Navbar zvono → vidiš "1" badge
3. `/bend/pozivnice`
**Očekivano:** Kartica pozivnice sa imenom benda, ko je poslao, Prihvati/Odbij dugmad.
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-10: Prihvati pozivnicu
**Koraci:**
1. `/bend/pozivnice` → klik "Prihvati"
2. Dialog "Pridruži se bendu" → dropdown instrument → izaberi "Vokal" (ili šta god)
3. "Prihvati pozivnicu"
**Očekivano:** Redirekt (ili flash) — ti si sada član benda. `/bend` lista pokazuje novi bend.
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-11: Odbij pozivnicu
**Preduslov:** Još jedna pending pozivnica (T-BAND-07 ponovljen na nekog drugog).
**Koraci:**
1. `/bend/pozivnice` → klik "Odbij"
**Očekivano:** Pozivnica nestaje sa liste, status DECLINED u bazi.
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-12: Izmena benda (admin)
**Preduslov:** Admin benda.
**Koraci:**
1. `/bend/<id>/upravljanje`
2. Izmeni bio → Sačuvaj
**Očekivano:** Toast "Sačuvano", promena se vidi na javnom profilu.
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-13: Uklanjanje člana
**Preduslov:** Admin benda sa 2+ članova.
**Koraci:**
1. `/bend/<id>/upravljanje` → pored člana klik "Ukloni" (ne sebe!)
**Očekivano:** Član uklonjen, potvrda, broj članova smanjen.
☐ Prošlo ☐ Palo — Beleška:

### T-BAND-14: Brisanje benda (admin)
**Preduslov:** Test bend iz T-BAND-03 (ne stvarni Zvučni Talasi!).
**Koraci:**
1. `/bend/<test-band-id>/upravljanje` → dno → "Obriši bend"
2. Potvrdi dialog
**Očekivano:** Redirekt na `/bend`, test bend nestao.
☐ Prošlo ☐ Palo — Beleška:

---

# 🎉 DOGAĐAJI

### T-EVENT-01: Lista događaja
**Koraci:**
1. `/dogadjaji`
**Očekivano:** Prikazani budući događaji (posle seed-a prazno; posle T-EVENT-02 biće barem 1).
☐ Prošlo ☐ Palo — Beleška:

### T-EVENT-02: Kreiraj događaj
**Preduslov:** Prijavljen.
**Koraci:**
1. `/dogadjaji/novi`
2. Naziv: "QA Jam Session"
3. Opis: "Test dogadjaj za QA pass"
4. Tip: Jam Session
5. Grad: "Beograd"
6. Mesto: "KC Grad"
7. Početak: datum/vreme u budućnosti (npr. 2026-05-15 20:00)
8. Kliknuti "Kreiraj događaj"
**Očekivano:** Redirekt na `/dogadjaji`, tvoj događaj prvi u listi. Ti si automatski GOING.
☐ Prošlo ☐ Palo — Beleška:

### T-EVENT-03: Detalji događaja
**Koraci:**
1. `/dogadjaji` → klik na event
**Očekivano:** Kompletne informacije — datum na srpskoj ćirilici ("петак, 15. мај 2026., 20:00"), lokacija, organizator, lista učesnika sa RSVP status-ima.
☐ Prošlo ☐ Palo — Beleška:

### T-EVENT-04: RSVP "Dolazim"
**Preduslov:** Prijavljen kao NE-organizator (drugi user).
**Koraci:**
1. `/dogadjaji/<id>` → klik "Dolazim"
**Očekivano:** Dugme dobija ring/highlight. "Dolazi (2)" (ili koliko god).
☐ Prošlo ☐ Palo — Beleška:

### T-EVENT-05: Promena RSVP na "Možda"
**Koraci:**
1. Na istom eventu → klik "Možda"
**Očekivano:** Highlight prelazi, "Možda" sekcija prikazuje tebe, "Dolazi" broj smanjen.
☐ Prošlo ☐ Palo — Beleška:

### T-EVENT-06: RSVP "Ne dolazim"
**Koraci:**
1. Klik "Ne dolazim"
**Očekivano:** Prelazi u tu sekciju.
☐ Prošlo ☐ Palo — Beleška:

### T-EVENT-07: Brisanje događaja (organizator)
**Preduslov:** Ti si kreator event-a iz T-EVENT-02.
**Koraci:**
1. `/dogadjaji/<id>` → klik "Obriši" → potvrdi dialog
**Očekivano:** Toast "Događaj je obrisan", redirekt na `/dogadjaji`, event nestao.
☐ Prošlo ☐ Palo — Beleška:

### T-EVENT-08: Brisanje tuđeg događaja
**Preduslov:** Event kreiran od drugog korisnika.
**Koraci:**
1. Otvori `/dogadjaji/<tudji-id>`
**Očekivano:** Dugme "Obriši" nije prikazano.
☐ Prošlo ☐ Palo — Beleška:

### T-EVENT-09: Filter po gradu
**Koraci:**
1. `/dogadjaji` → input "Grad" unesi "Beograd" → klik Filtriraj
**Očekivano:** Lista filtrirana, samo Beograd događaji.
☐ Prošlo ☐ Palo — Beleška:

### T-EVENT-10: Filter po tipu
**Koraci:**
1. `/dogadjaji` → dropdown tip → "Jam Session"
**Očekivano:** Samo jam session events.
☐ Prošlo ☐ Palo — Beleška:

---

# ⭐ RECENZIJE

### T-REVIEW-01: Ostavi recenziju (valid)
**Preduslov:** Prijavljen, otvoren profil drugog korisnika (ne svoj).
**Koraci:**
1. Profil → sekcija "Ostavi recenziju"
2. Klik 5 zvezdica
3. Text "Odličan muzičar"
4. Kontekst "Jam session, april 2026"
5. Klik "Pošalji recenziju"
**Očekivano:** Toast "Recenzija sačuvana", sekcija "Recenzije" pojavi tvoju recenziju.
☐ Prošlo ☐ Palo — Beleška:

### T-REVIEW-02: Ne može se recenzirati sebe
**Koraci:**
1. Otvori svoj profil
**Očekivano:** Sekcija "Ostavi recenziju" NIJE prikazana.
☐ Prošlo ☐ Palo — Beleška:

### T-REVIEW-03: Dupla recenzija
**Preduslov:** Već si dao recenziju tom userima (T-REVIEW-01).
**Koraci:**
1. Otvori isti profil ponovo
**Očekivano:** Sekcija recenzije ili nije prikazana ili pokazuje "Već si recenzirao".
☐ Prošlo ☐ Palo — Beleška:

### T-REVIEW-04: Recenzija bez zvezde
**Koraci:**
1. Profil → unesi text bez klika na zvezdu → "Pošalji"
**Očekivano:** Dugme disabled dok ne klikneš zvezdu.
☐ Prošlo ☐ Palo — Beleška:

---

# 🚨 PRIJAVE (Reports)

### T-REPORT-01: Prijavi korisnika
**Preduslov:** Otvoren tuđi profil.
**Koraci:**
1. Klik flag ikonu → dijalog "Prijavi korisnika"
2. Razlog: SPAM (ili drugi)
3. Klik "Pošalji prijavu"
**Očekivano:** Toast "Prijava je uspešno poslata" ili slično, dialog se zatvara.
☐ Prošlo ☐ Palo — Beleška:

### T-REPORT-02: Dupla prijava
**Koraci:**
1. Isti user, ponovo flag
**Očekivano:** Toast "Već si prijavio ovog korisnika" ili dupla prijava odbijena.
☐ Prošlo ☐ Palo — Beleška:

---

# ⚙️ PODEŠAVANJA

### T-SET-01: Pregled stranice
**Preduslov:** Prijavljen.
**Koraci:**
1. `/podesavanja`
**Očekivano:** 4 sekcije: Promena lozinke, Email, Notifikacije, Obriši nalog. Prikazuje trenutni email.
☐ Prošlo ☐ Palo — Beleška:

### T-SET-02: Promena lozinke (valid)
**Koraci:**
1. Trenutna lozinka: `Demo123!`
2. Nova lozinka 2×: `NewPass456!`
3. Klik "Sačuvaj"
**Očekivano:** Redirekt na `/prijava?razlog=password-changed`, amber banner "Lozinka je promenjena". Prijavi se sa novom lozinkom.
**Važno:** Posle testa vrati na `Demo123!`.
☐ Prošlo ☐ Palo — Beleška:

### T-SET-03: Promena lozinke — pogrešna stara
**Koraci:**
1. Trenutna: `Pogresna123!`
2. Nova 2×: `NewPass456!`
3. Klik
**Očekivano:** Greška "Pogrešna trenutna lozinka", nije promenjena.
☐ Prošlo ☐ Palo — Beleška:

### T-SET-04: Promena lozinke — nova ne odgovara potvrdi
**Koraci:**
1. Trenutna: `Demo123!`
2. Nova: `New1!`
3. Potvrdi: `New2!`
**Očekivano:** Inline greška "Lozinke se ne poklapaju" ili slično. Dugme disabled.
☐ Prošlo ☐ Palo — Beleška:

### T-SET-05: Promena email-a (request)
**Koraci:**
1. Unesi novi email: `demo1-new@bandmatch.test`
2. Klik "Promeni email"
**Očekivano:** Toast "Verifikacioni link je poslat". Email poslat preko Resend na novi email.
☐ Prošlo ☐ Palo — Beleška:

### T-SET-06: Promena email-a (confirm)
**Preduslov:** Imaš token iz baze.
```bash
# identifier='emailchange:<userid>' ili slično — proveri lib/tokens.ts TOKEN_TYPES
```
**Koraci:**
1. Otvori `/potvrdi-novi-email/<token>`
**Očekivano:** Signout + redirekt na `/prijava?razlog=email-changed`. Posle login-a sa NOVIM email-om potvrdiš.
☐ Prošlo ☐ Palo — Beleška:

### T-SET-07: Toggle email notifikacije
**Koraci:**
1. Switch "Email notifikacije" → prebaci off
**Očekivano:** Switch pomeri, optimistic update, persist posle reload-a.
☐ Prošlo ☐ Palo — Beleška:

### T-SET-08: Dijalog obriši nalog
**Koraci:**
1. Klik "Obriši nalog"
**Očekivano:** AlertDialog otvara se sa upozorenjem, password polje, dugme "Obriši" crveno.
**Važno:** NE KLIKATI potvrdu — samo testiraj da se dialog otvara! Otkazi.
☐ Prošlo ☐ Palo — Beleška:

### T-SET-09: Brisanje naloga — pogrešna lozinka
**Koraci:**
1. Dialog → pogrešna lozinka → klik "Obriši"
**Očekivano:** Greška, nalog nije obrisan.
☐ Prošlo ☐ Palo — Beleška:

### T-SET-10: Brisanje naloga (test user!)
**Preduslov:** Kreirao si test-manual-01 u T-AUTH-08. Ulogovan si kao taj user.
**Koraci:**
1. `/podesavanja` → Obriši nalog → unesi lozinku → Obriši
**Očekivano:** Signout, redirekt na `/`, nalog i svi podaci obrisani. Pokušaj login sa tim emailom → "Ne postoji".
**Važno:** NE BRISATI demo naloge!
☐ Prošlo ☐ Palo — Beleška:

---

# 🏫 ŠKOLA (SuperVoice)

### T-SCHOOL-01: Javna stranica škole
**Preduslov:** Bilo prijavljen ili ne.
**Koraci:**
1. `/skola/supervoice`
**Očekivano:** Prikazan header škole (ime, grad, website link), opis, lista verifikovanih studenata (~5 demo-a).
☐ Prošlo ☐ Palo — Beleška:

### T-SCHOOL-02: Nevalidan slug
**Koraci:**
1. `/skola/nepostoji`
**Očekivano:** 404 stranica.
☐ Prošlo ☐ Palo — Beleška:

### T-SCHOOL-03: Verifikacioni kod dijalog
**Preduslov:** Prijavljen.
**Koraci:**
1. `/skola/supervoice` → klik "Unesi kod"
**Očekivano:** Dijalog sa input poljem za kod.
☐ Prošlo ☐ Palo — Beleška:

### T-SCHOOL-04: Nevalidan kod
**Koraci:**
1. Dialog → unesi `XX-000-XXX` → Submit
**Očekivano:** Greška "Kod nije validan" ili slično.
☐ Prošlo ☐ Palo — Beleška:

---

# 🔔 NOTIFIKACIJE

### T-NOTIF-01: Zvono u navbar-u
**Preduslov:** Prijavljen.
**Koraci:**
1. Pogledaj gornji desni ugao
**Očekivano:** Zvono ikona vidljiva. Badge brojač ako ima nepročitanih.
☐ Prošlo ☐ Palo — Beleška:

### T-NOTIF-02: Otvoriti dropdown
**Koraci:**
1. Klik zvono
**Očekivano:** Dropdown sa listom notifikacija (ili "Nema obaveštenja" empty state).
☐ Prošlo ☐ Palo — Beleška:

### T-NOTIF-03: Notifikacija za band pozivnicu (realtime)
**Preduslov:** Pokrenut test T-BAND-07 (neko drugi).
**Koraci:**
1. Ti si invited user (demo3)
2. Otvori aplikaciju, pogledaj zvono
**Očekivano:** Badge "1" se pojavi BEZ reload-a. Klik na notifikaciju → `/bend/pozivnice`.
☐ Prošlo ☐ Palo — Beleška:

### T-NOTIF-04: Notifikacija za novu poruku
**Preduslov:** Drugi user ti piše poruku.
**Koraci:**
1. Sedi na dashboard-u
**Očekivano:** Badge na zvonu se ažurira realtime (Socket.io).
☐ Prošlo ☐ Palo — Beleška:

### T-NOTIF-05: Označavanje kao pročitano
**Koraci:**
1. Klik zvono → klik na notifikaciju
**Očekivano:** Redirekt na odgovarajuću stranicu. Badge count smanji, notifikacija označena kao read.
☐ Prošlo ☐ Palo — Beleška:

---

# 🎨 UI/UX (Tema, Mobile, Pristupačnost)

### T-UX-01: Dark mode toggle
**Koraci:**
1. Klik na sun/moon ikonu u navbar-u
**Očekivano:** Pozadina prelazi iz tamne u svetlu (ili obratno), ikona menja. Persist posle reload-a.
☐ Prošlo ☐ Palo — Beleška:

### T-UX-02: System theme
**Preduslov:** OS ti je u tamnom modu (macOS → Settings).
**Koraci:**
1. Očisti localStorage (`localStorage.clear()` u DevTools) → reload
**Očekivano:** App prati OS temu.
☐ Prošlo ☐ Palo — Beleška:

### T-UX-03: Mobile viewport (hamburger meni)
**Koraci:**
1. DevTools → responsive mode → 375×667 (iPhone SE)
2. Reload
**Očekivano:** Navbar linkovi sakriveni, pojavljuje se hamburger ikona. Klik → Sheet desno otvara navigaciju.
☐ Prošlo ☐ Palo — Beleška:

### T-UX-04: Mobile — screen reader naslov
**Preduslov:** VoiceOver (macOS) aktiviran.
**Koraci:**
1. Mobile view → klik hamburger
**Očekivano:** VoiceOver čita "Navigacija" kad se otvori. (Proverava fix za a11y.)
☐ Prošlo ☐ Palo — Beleška:

### T-UX-05: Forme — inline validacija
**Koraci:**
1. `/registracija` → email bez @ → Tab
**Očekivano:** HTML5 validation error prikazan.
☐ Prošlo ☐ Palo — Beleška:

### T-UX-06: Toast pozicija
**Koraci:**
1. Izvrši bilo koji uspešni submit (npr. sačuvaj profil)
**Očekivano:** Toast pojavi se u gornjem desnom (ili donjem desnom) uglu, nestaje posle ~3s.
☐ Prošlo ☐ Palo — Beleška:

---

# 🛡️ ACCESS CONTROL (dozvole, 404, greške)

### T-ACCESS-01: 404 na nepostojeći profil
**Koraci:**
1. `/profil/nonexistent-id-123`
**Očekivano:** 404 stranica. (Napomena: trenutno na engleskom "This page could not be found" — poznat minor issue.)
☐ Prošlo ☐ Palo — Beleška:

### T-ACCESS-02: 404 na nepostojeći bend/event
**Koraci:**
1. `/bend/fake`, `/dogadjaji/fake`
**Očekivano:** 404 za oba.
☐ Prošlo ☐ Palo — Beleška:

### T-ACCESS-03: Access kontrola — band management bez admin prava
**Preduslov:** Member (ne admin) benda.
**Koraci:**
1. Otvori `/bend/<id>/upravljanje`
**Očekivano:** Redirekt na javni `/bend/<id>`.
☐ Prošlo ☐ Palo — Beleška:

### T-ACCESS-04: Access — prepoznavanje ko sam
**Koraci:**
1. Login kao demo1 → `/profil/<demo2-id>`
**Očekivano:** Dugmad "Sačuvaj", "Prijavi", "Pošalji poruku", "Pozovi u bend" vidljiva. Sekcija "Ostavi recenziju" vidljiva.
2. Otvori svoj profil
**Očekivano:** Te dugmad NEMAJU, umesto njih "Izmeni profil" dugme.
☐ Prošlo ☐ Palo — Beleška:

### T-ACCESS-05: Nenavlačeni endpoint (SQL injection pokušaj)
**Koraci:**
1. `/pretraga?q=' OR 1=1--`
**Očekivano:** Nema grešaka, vrati prazne rezultate ili normalne — NE RUSI aplikaciju.
☐ Prošlo ☐ Palo — Beleška:

### T-ACCESS-06: XSS pokušaj u bio polju
**Koraci:**
1. `/profil/izmeni` → Bio: `<script>alert('XSS')</script>`
2. Sačuvaj → otvori svoj profil
**Očekivano:** Text se prikaže KAO TEXT (sa escape-ovanim < >), ne izvršava se script.
☐ Prošlo ☐ Palo — Beleška:

---

# 🚀 PERFORMANCE / SMOKE

### T-PERF-01: Dashboard load time
**Koraci:**
1. Prvo učitavanje `/dashboard` — meri vreme
**Očekivano:** < 2s na localhost.
☐ Prošlo ☐ Palo — Beleška:

### T-PERF-02: Console — 0 grešaka
**Koraci:**
1. Otvori DevTools Console
2. Prođi kroz 5-10 stranica
**Očekivano:** Nema crvenih greška. Samo žute warnings su OK.
☐ Prošlo ☐ Palo — Beleška:

### T-PERF-03: Network — 0 crvenih
**Koraci:**
1. DevTools Network
2. Prođi kroz aplikaciju
**Očekivano:** Nema 4xx/5xx odgovora (osim 404 za namerne test flow-ove).
☐ Prošlo ☐ Palo — Beleška:

### T-PERF-04: Large profile (20+ bendovi)
**Preduslov:** User koji je u puno bendova (seed ne pokriva, preskoči).
**Koraci:**
1. Open /bend
**Očekivano:** Load < 2s, lista renderuje sve.
☐ Prošlo ☐ Palo — Beleška:

### T-PERF-05: Search sa velikim rezultatima
**Preduslov:** >50 muzičara (seed ima samo 15, preskoči).
☐ Prošlo ☐ Palo — Beleška:

---

# 📊 Ukupan rezultat

**Datum prolaza testa:** _______
**Verzija build-a (git commit):** _______

| Grupa | Ukupno | Prošlo | Palo |
|---|---|---|---|
| Auth | 16 | | |
| Profil | 14 | | |
| Pretraga | 11 | | |
| Dashboard | 4 | | |
| Poruke | 7 | | |
| Bendovi | 14 | | |
| Događaji | 10 | | |
| Recenzije | 4 | | |
| Prijave | 2 | | |
| Podešavanja | 10 | | |
| Škola | 4 | | |
| Notifikacije | 5 | | |
| UI/UX | 6 | | |
| Access control | 6 | | |
| Performance | 5 | | |
| **UKUPNO** | **118** | | |

---

# 🐛 Otkriveni bug-ovi (popuni tokom testa)

| ID | Naziv | Opis | Korak | Screenshot/log |
|---|---|---|---|---|
| | | | | |

---

## Poznati minor UX issue-i (pre testa)

1. `T-AUTH-16` — `/prijava` ne redirect-uje ulogovane korisnike
2. `T-BAND-08` — dropdown "Pozovi u bend" ne filtrira bendove gde je user već član (server ipak validira)
3. `T-ACCESS-01` — 404 stranica je na engleskom

*Planirano za Stage 5 UX polish.*

---

*Plan kreiran 2026-04-14 za sveobuhvatan manuelni regression test. Za pitanja ili dopunu kontaktiraj dev tim.*
