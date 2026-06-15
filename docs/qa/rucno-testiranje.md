# BandMatch — Vodič za ručno testiranje (po flowovima)

> Praktičan, „klik po klik" vodič da sam prođeš kroz **sve** tokove aplikacije, redom kojim ih korisnik prirodno doživljava.
> Za detaljan matrix pojedinačnih slučajeva vidi `test-plan-v2.md`; ovaj dokument je za ručni prolazak od početka do kraja.

**Kako koristiti:** prolazi sekcije redom. Svaka stavka ima ☐ kvadratić — čekiraj kad prođe. Ako nešto ne radi kako piše pod **Očekivano**, to je bug — zapiši u `test-results.md`.

---

## 🛠️ Priprema (jednom)

☐ Pokreni dev server: `pnpm --filter web dev` → otvori `http://localhost:3000`
☐ Baza je seedovana (ako nije: `pnpm --filter web seed`)
☐ Testiraj u **dva browsera** (ili normal + incognito) da možeš biti dva korisnika istovremeno (poruke, pozivnice, recenzije)
☐ Probaj i **dark i light** temu (toggle u headeru/podešavanjima)

### Nalozi (iz seed-a) — lozinka za sve: `Demo123!`
- **Korisnik A / Admin** — `demo1@bandmatch.test` (Milica Petrović; ima admin pristup `/admin`)
- **Korisnik B** — `demo2@bandmatch.test` (drugi korisnik za 2-stranačke flowove)
- Postoji i više demo muzičara i bendova za pretragu.

---

## 1. Registracija → verifikacija → onboarding (novi korisnik)

> Koristi **novu** email adresu koju nemaš u bazi (npr. `test+1@bandmatch.test`).

☐ `/registracija` — pošalji sa **slabom** lozinkom → **Očekivano:** odbijeno uz poruku o jačini lozinke
☐ Pošalji sa **postojećim** email-om (`demo1@bandmatch.test`) → **Očekivano:** odbijeno (email zauzet)
☐ Registruj se sa novim email-om + jakom lozinkom → **Očekivano:** redirekt na „Proveri email" (`/proveri-email`)
☐ Otvori verifikacioni link (u dev-u: konzola/log servera ili Resend) → **Očekivano:** email potvrđen, vodi u onboarding
☐ Otvori **nevažeći** verifikacioni token (izmeni par karaktera u URL-u) → **Očekivano:** poruka da link nije validan
☐ **Onboarding wizard** (`/onboarding`): prođi sve korake (osnovni podaci, instrumenti, žanrovi, lokacija, namera…)
  ☐ Pokušaj „Dalje" sa praznim obaveznim poljima → **Očekivano:** blokira i prikazuje grešku
  ☐ Popuni do kraja → **Očekivano:** redirekt na `/dashboard`, profil kreiran
☐ Odjavi se i prijavi ponovo tim nalogom → **Očekivano:** ide direktno na dashboard (onboarding se ne ponavlja)

---

## 2. Prijava / odjava / zaštita ruta

☐ `/prijava` sa **pogrešnom** lozinkom → **Očekivano:** greška, ostaje na prijavi
☐ Prijava sa tačnim podacima (`demo1`) → **Očekivano:** dashboard, ime/pozdrav korisnika u headeru
☐ Dok si **odjavljen**, otvori `/dashboard` direktno → **Očekivano:** redirekt na `/prijava?callbackUrl=%2Fdashboard`; posle prijave te vraća na traženu stranu
☐ Odjava → **Očekivano:** vraća na javnu/landing stranu, zaštićene rute više nedostupne
☐ (Ako su podešeni) Google/Facebook dugmad na prijavi → **Očekivano:** vode na provajdera

### Reset lozinke
☐ `/zaboravljena-lozinka` → unesi email → **Očekivano:** generička poruka „Link poslat" (ista i za nepostojeći email — ne otkriva da li nalog postoji)
☐ Otvori **nevažeći** reset token `/nova-lozinka/<smeće>` → **Očekivano:** „Link nije validan"
☐ Otvori validan reset link → postavi novu lozinku → **Očekivano:** uspeh, prijava radi sa novom lozinkom; **stare sesije odjavljene** (tokenVersion)

---

## 3. Profil i mediji

☐ `/profil/izmeni` — promeni ime, bio, instrumente, žanrove, grad → Sačuvaj → **Očekivano:** izmene vidljive odmah na profilu
☐ Promeni **avatar** (upload slike) → **Očekivano:** nova slika se prikazuje; stara zamenjena (ne gomila se)
☐ Upload nedozvoljenog tipa fajla (npr. `.txt` kao avatar) → **Očekivano:** odbijeno
☐ **Mediji** (audio/video showcase): dodaj fajl → **Očekivano:** upload prolazi, prikazuje se status obrade, na kraju je vidljiv/playable
☐ Obriši medij → **Očekivano:** nestaje iz prikaza
☐ Otvori **tuđi** profil (`/profil/<id>` nekog demo muzičara) → **Očekivano:** vidiš „Podudaranje sa tvojim profilom" (match karticu), medije, dugmad Poruka/Sačuvaj/Prijavi
☐ Otvori **svoj** profil → **Očekivano:** nema dugmadi Poruka/Prijavi/forme za recenziju nad samim sobom

---

## 4. Pretraga i matching

☐ `/pretraga` — učitaj rezultate → **Očekivano:** lista muzičara, **tvoj profil nije u rezultatima**
☐ Filtriraj po **žanru** → **Očekivano:** URL dobija `?genres=…`, rezultati se sužavaju
☐ Filtriraj po instrumentu / gradu / nameri → **Očekivano:** rezultati se ažuriraju, brojač/empty-state korektan
☐ Tab **Bendovi** → **Očekivano:** prikazuje bendove
☐ Na telefonu (uska širina): filteri se sklapaju u collapsible → **Očekivano:** otvaranje/zatvaranje radi, nema horizontalnog skrola

---

## 5. Dashboard i Sačuvano

☐ `/dashboard` — pozdrav poštuje rod (ž: „Dobrodošla", m: „Dobrodošao") → **Očekivano:** tačno za prijavljeni nalog
☐ Klikni „Sačuvaj" na nekom profilu → **Očekivano:** odmah se menja stanje (optimistično), toast potvrda
☐ `/sacuvano` → **Očekivano:** sačuvani profili su tu; **banovani korisnici se ne prikazuju**
☐ Ukloni iz sačuvanih → **Očekivano:** nestaje

---

## 6. Poruke (potrebna 2 naloga / 2 browsera)

> Browser 1 = demo1 (Milica), Browser 2 = demo2.

☐ B1: otvori tuđi profil → „Pošalji poruku" → **Očekivano:** otvara se konverzacija
☐ B1: pošalji poruku → **Očekivano:** poruka se pojavljuje, lista se skroluje na dno
☐ B2: otvori `/poruke` → **Očekivano:** konverzacija ima indikator nepročitanog
☐ B2: otvori konverzaciju → **Očekivano:** indikator nestaje (pročitano), vidi poruku od B1
☐ B2: odgovori → B1 vidi odgovor (idealno u realnom vremenu bez refresha)
☐ Header konverzacije pokazuje **ime druge osobe** i polje za unos
☐ Na telefonu: „nazad" dugme vodi sa chata na listu; visina ekrana korektna (bez dvostrukog skrola)

---

## 7. Bendovi (CRUD + pozivnice + članstvo)

☐ `/bend/novi` — wizard ima **5 koraka** (ne 6) → prođi: osnovno, žanrovi, lokacija, potrage/instrumenti, pregled
  ☐ „Dalje" na praznom koraku 1 → **Očekivano:** validacija blokira
  ☐ Kreiraj bend → **Očekivano:** redirekt na stranicu benda, ti si ADMIN člana
☐ `/bend` — lista mojih bendova → **Očekivano:** novi bend je tu
☐ `/bend/<id>/upravljanje` — izmeni podatke benda → Sačuvaj → **Očekivano:** izmene vidljive
☐ **Pozivnica:** pozovi `demo2` u bend (sa obaveznim instrumentom) → **Očekivano:** pozivnica kreirana; ponovni isti poziv → spречен (nema duplikata)
☐ B2: `/bend/pozivnice` → **Očekivano:** vidi pozivnicu; Prihvati → postaje član; ili Odbij → nestaje
☐ Linkovi ka bendu vode na `/bend/...` (ne 404 na `/bendovi`)
☐ Obriši bend (kao admin benda) → **Očekivano:** confirm, pa nestaje iz liste

---

## 8. Događaji i RSVP

☐ `/dogadjaji` — lista događaja
☐ `/dogadjaji/novi` — kreiraj **validan** budući događaj (datum u budućnosti) → **Očekivano:** redirekt na listu, događaj vidljiv
☐ Pokušaj kreirati događaj sa datumom **u prošlosti** → **Očekivano:** odbijeno uz „mora biti u budućnosti"
☐ Pokušaj sa krajem **pre** početka → **Očekivano:** odbijeno
☐ Otvori događaj → RSVP „Dolazim" / „Ne dolazim" → **Očekivano:** stanje se menja, broj prijavljenih ažuriran
☐ Otvori **otkazan** događaj → **Očekivano:** badge „otkazan", RSVP dugmad **onemogućena**, tekst „prijave nisu moguće"
☐ Otvori **prošao** događaj → **Očekivano:** RSVP onemogućen uz odgovarajuću poruku
☐ Obriši svoj događaj → **Očekivano:** confirm, pa nestaje

---

## 9. Recenzije

☐ Otvori profil korisnika kog **nisi** ocenio → tab „Recenzije" → **Očekivano:** vidiš formu „Ostavi recenziju"
  ☐ Pošalji bez ocene (zvezdica) → **Očekivano:** dugme „Pošalji recenziju" onemogućeno dok ne izabereš ocenu
  ☐ Ostavi ocenu + tekst → Pošalji → **Očekivano:** recenzija se pojavljuje, ocenjeni dobija notifikaciju (link vodi na njegov profil)
☐ Pokušaj oceniti **istog** korisnika ponovo → **Očekivano:** nije moguće (već ocenjen)
☐ Na **svom** profilu → **Očekivano:** nema forme za recenziju

---

## 10. Prijave (reports)

☐ Na tuđem profilu → „Prijavi" → **Očekivano:** dijalog se otvara
  ☐ „Pošalji prijavu" bez izabranog razloga → **Očekivano:** onemogućeno
  ☐ Izaberi razlog + opis → Pošalji → **Očekivano:** potvrda, prijava ide u admin red

---

## 11. Podešavanja naloga

☐ `/podesavanja` — promeni ime/notifikacione opcije → **Očekivano:** sačuvano
☐ Promeni **email** → **Očekivano:** šalje potvrdu na novi email; posle potvrde (`/potvrdi-novi-email/<token>`) email ažuriran; **sesije invalidovane**
☐ Promeni **lozinku** → **Očekivano:** traži staru, postavlja novu, stare sesije odjavljene
☐ Email notifikacije ON/OFF → **Očekivano:** poštuje se
☐ **Brisanje naloga** (oprezno — koristi namenski test nalog) → **Očekivano:** confirm, nalog i podaci uklonjeni, odjava

---

## 12. Školska verifikacija

☐ Na profilu/izmeni → traži verifikaciju kroz školu (izaberi partnera) → **Očekivano:** zahtev poslat, status „na čekanju"
☐ `/skola/<slug>` — javna strana škole → **Očekivano:** učitava se, prikazuje podatke partnera

---

## 13. Notifikacije

☐ Zvonce u headeru pokazuje **broj** nepročitanih → **Očekivano:** tačan broj
☐ Otvori dropdown → **Očekivano:** naslov + telo + kontekst (npr. „X dolazi na tvoj događaj", nova poruka, recenzija)
☐ Po otvaranju → **Očekivano:** badge se očisti (mark-read)
☐ Klik na notifikaciju → **Očekivano:** vodi na relevantnu stranu (profil/događaj/konverzacija)

---

## 14. Admin panel (nalog demo1 / Milica)

☐ `/admin` — **Očekivano:** „Pregled" sa statistikom (Pending prijave, Aktivni korisnici…)
☐ `/admin/prijave` — red prijava sa tabovima (Pending / Pregledane / Rešene / Odbijene)
  ☐ Otvori prijavu → vidi target preview + akcije (Upozori / Banuj / Sakrij / Reši / Odbij)
  ☐ „Reši (bez akcije)" → confirm → **Očekivano:** status RESOLVED, izlazi iz Pending
  ☐ (Oprezno, destruktivno) Banuj test korisnika → **Očekivano:** korisnik banovan; njegov profil postaje **404** za druge; nestaje iz pretrage/sačuvanog
  ☐ Odbanuj ga → **Očekivano:** vraćen; ne možeš banovati/odbanovati **samog sebe**
☐ `/admin/korisnici` — lista + filteri; otvori korisnika → detalj sa tabovima
☐ `/admin/audit` — **Očekivano:** beleži akcije (RESOLVE_REPORT, BAN/UNBAN sa razlozima), klikabilni targeti
☐ Prijavi se kao **običan** korisnik (demo2) i otvori `/admin` → **Očekivano:** 404 (nema pristup)

---

## 15. Bezbednost i ivični slučajevi

☐ Otvori `/profil/<nepostojeći-id>` → **Očekivano:** 404, ne pada aplikacija
☐ Otvori `/banovan` direktno → **Očekivano:** prikazuje stranu za banovane
☐ Pokušaj otvoriti tuđu konverzaciju po ID-u u koju nisi uključen → **Očekivano:** zabranjeno/404
☐ Path-traversal na uploads (`/api/uploads/../...`) → **Očekivano:** blokirano
☐ Uploadovani fajl (avatar) se servira → otvori URL slike direktno → **Očekivano:** HTTP 200, `image/*` (ne 404)

---

## 16. Mobilni prolaz (uska širina ~390px)

> Prođi sve glavne strane na telefonu (ili DevTools device toolbar). Za svaku:

☐ Nema horizontalnog skrola / preklapanja
☐ Dugmad i tekst čitljivi, razmaci uredni
☐ Liste/tabele se prilagođavaju (kolone se sakrivaju, kartice umesto tabela)
☐ Konkretno proveri: dashboard, pretraga (collapsible filteri), profil (hero), poruke (chat + nazad), događaji, bend, admin (tabele bez prelivanja)

---

## ✅ Minimalni „smoke" set (pre svakog deploy-a)

1. Prijava (demo1) → dashboard se učita
2. Pretraga → otvori profil → pošalji poruku
3. Kreiraj događaj (budući) → RSVP → obriši
4. Admin: otvori `/admin/prijave`, reši jednu prijavu
5. Odjava → zaštićena ruta redirektuje na prijavu

> Automatski E2E (`pnpm --filter web test:e2e`) pokriva većinu ovih tačaka i pada u CI na svaki push ako nešto pukne — ručni prolaz je za ono što E2E ne hvata (realtime sa 2 naloga, email, vizuelni detalji, mobilni osećaj).
