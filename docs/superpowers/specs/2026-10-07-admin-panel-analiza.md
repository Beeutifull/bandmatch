# Admin panel — analiza postojećeg stanja i predlog novih funkcija

**Datum:** 2026-10-07
**Status:** analiza; predlozi čekaju prioritizaciju
**Povezano:** [`../../admin-panel.md`](../../admin-panel.md), [`2026-04-30-super-user-moderacija-design.md`](./2026-04-30-super-user-moderacija-design.md), [`../../strategy/2026-10-07-supervoice-freemium.md`](../../strategy/2026-10-07-supervoice-freemium.md)

---

## 1. Šta admin danas ima

Admin panel je urađen kao **Faza 1: moderacija**. Ruta je `/admin`, a ne-admin dobija 404, da se ne oda da ruta postoji. Pristup štite layout (`requireAdmin()`) i middleware.

### Ekrani

| Ekran | Sadržaj |
|---|---|
| **Pregled** `/admin` | Četiri broja: pending prijave, banovani korisnici, admin akcije u 24 h, „aktivni korisnici“. Nema grafikona ni trendova. |
| **Prijave** `/admin/prijave` | Lista prijava sa filterom po statusu, 25 po strani, sortirano od najnovijih |
| **Detalj prijave** | Pregled prijavljenog sadržaja (korisnik, medij, recenzija, događaj), broj ostalih prijava protiv istog korisnika, akcije |
| **Korisnici** `/admin/korisnici` | Lista sa filterom: svi, aktivni, sa upozorenjem, banovani. Kolone: ime, email, grad, status, kreiran, poslednja aktivnost |
| **Detalj korisnika** | Tabovi: akcije, prijave protiv, prijave koje je podneo, sakriven sadržaj, audit |
| **Audit log** `/admin/audit` | Sve admin akcije, 50 po strani |

### Akcije

| Akcija | Šta radi |
|---|---|
| **Upozorenje** | Upisuje upozorenje, povećava brojač, šalje in-app notifikaciju |
| **Ban** | Blokira nalog, poništava sesije, kaskadno sređuje bendove (promoviše člana ili briše bend), otkazuje događaje, briše pozivnice, šalje email |
| **Skidanje bana** | Vraća pristup. Kaskada se ne vraća |
| **Sakrij medij ili recenziju** | Samo iz prijave |
| **Otkaži događaj** | Samo iz prijave |
| **Reši, odbij ili označi prijavu** | Menja status, obaveštava prijavioca |

Sve akcije idu u audit log sa razlogom.

## 2. Rupe i greške u postojećem panelu

Poređano po važnosti.

1. **Školska verifikacija prihvata bilo koji izmišljen kod.** Kod oblika „SV-“ plus 4 do 10 znakova prolazi ako ga niko nije iskoristio. Bilo ko dobija SuperVoice bedž. Admin ne može da vidi, izda ni opozove verifikacije. **Ovo je preduslov za svaki model sa školama.**
2. **Vraćanje sakrivenog sadržaja ne postoji u UI-ju.** Server akcije za vraćanje medija, recenzija i događaja postoje, ali ih nijedno dugme ne poziva. Greška moderatora se ne može ispraviti kroz panel.
3. **Filteri koje dokumentacija opisuje nisu u UI-ju.** Filter po tipu i razlogu prijave, pretraga korisnika po imenu i emailu, i filteri audit loga rade samo ručnim unosom u URL.
4. **„Aktivni korisnici“ na pregledu znači „svi koji nisu banovani“.** Broj zavarava.
5. **Ban briše bend bez drugih članova** (hard delete), suprotno principu „sakrij, ali sačuvaj“ iz specifikacije. Skidanje bana ga ne vraća.
6. **Admin panel nema navigaciju na mobilnom.** Sidebar je sakriven ispod `md` širine.
7. **Admin uloge se ne mogu oduzeti kroz aplikaciju.** Uklanjanje emaila iz `ADMIN_EMAILS` ne skida prava; treba ručna izmena u bazi. Admin može da banuje drugog admina.
8. **Detalj korisnika ne prikazuje** tekst upozorenja, bezbednosne događaje, bendove, događaje, galeriju, status verifikacije emaila ni školsku verifikaciju.
9. **E2E testovi pokrivaju samo učitavanje stranica.** Nijedna akcija (ban, upozorenje, sakrivanje) nije testirana.

Popravljeno 2026-10-07 na grani `fix/security-perf-quick-wins`: ban sada prekida i već otvorene socket konekcije banovanog korisnika.

## 3. Predlog novih funkcija

### 3.1 Brzi popravci postojećeg (mali napor)

- Dugmad za vraćanje sakrivenog sadržaja u tabu „Sakriven sadržaj“.
- UI kontrole za postojeće URL filtere i polje za pretragu korisnika.
- Pravi broj aktivnih korisnika: aktivni u poslednjih 7 i 30 dana po poslednjoj aktivnosti.
- Mobilna navigacija za admin.
- Prikaz metapodataka u audit logu (npr. koliko je bendova obrisano banom).
- Zaštita od banovanja drugog admina.

### 3.2 Upravljanje školama (preduslov za SuperVoice model)

- **CRUD škola partnera** umesto hardkodovane liste u kodu.
- **Izdavanje kodova u serijama:** jednokratni kodovi sa rokom važenja, vezani za školu i program. Atomska potrošnja koda.
- **Lista verifikovanih polaznika** po školi, sa opozivom verifikacije (npr. kad polaznik prestane da ide na časove).
- **Uloga osoblja škole:** zaposleni u SuperVoice-u vidi samo svoje polaznike i kodove, bez pristupa moderaciji.

### 3.3 Analitika (najveća praznina)

Trenutno ne postoji nikakva analitika ni export.

- **Rast:** registracije po nedelji, aktivni korisnici dnevno, nedeljno i mesečno.
- **Aktivacioni levak:** registracija, završen onboarding, prva poruka, prvi bend ili događaj. Pokazuje gde ljudi odustaju.
- **Ponuda i potražnja po gradu:** koje instrumente bendovi traže, a kojih muzičara ima. Primer: „u Nišu bendovi traže bubnjare, a nema ih“. Ovo je direktno upotrebljivo za SuperVoice marketing i Instagram objave.
- **Zdravlje zajednice:** poruke dnevno, procenat razgovora sa odgovorom, broj novih bendova.
- **Školski izveštaj:** broj verifikovanih polaznika, njihova aktivnost, koliko ih je našlo bend.

### 3.4 Sadržaj i zajednica

- **Istaknuti muzičar ili bend meseca** na početnoj strani, povezan sa Instagram objavama.
- **Priče o uspehu:** admin dodaje priču sa snimkom i linkovima na profile.
- **Obaveštenja svima ili ciljano** po gradu, instrumentu ili školi, npr. „jam sesija u SuperVoice-u u petak“.
- **Lista svih događaja i bendova** sa mogućnošću isticanja.

### 3.5 Podrška korisnicima (Faza 2 iz specifikacije)

- Ručna verifikacija emaila i ponovno slanje verifikacionog emaila.
- Odjava sa svih uređaja za korisnika (povećanje verzije tokena).
- Pregled bezbednosnih događaja: neuspele prijave, promena lozinke i emaila.
- Pregled profila „kao korisnik“, samo za čitanje.

### 3.6 Moderacija, sledeći korak

- Prijava poruke: tip `Message` danas ne postoji među tipovima prijave.
- Privremena suspenzija sa rokom umesto trajnog bana.
- Masovne akcije u listi prijava.

### 3.7 Operativa

- Status obrade medija: video snimci u obradi, neuspeli poslovi, zauzeće diska.
- Kasnije, uz monetizaciju: pretplate, promo kodovi, popusti za studio.

## 4. Predloženi redosled

1. **Školska verifikacija sa kodovima i upravljanje školama** (3.2). Bez ovoga bedž nema vrednost.
2. **Brzi popravci** (3.1).
3. **Analitika** (3.3), počevši od levka i ponude i potražnje po gradu.
4. Sadržaj i zajednica (3.4), usklađeno sa SuperVoice Instagram planom.
5. Podrška korisnicima i moderacija (3.5, 3.6).
