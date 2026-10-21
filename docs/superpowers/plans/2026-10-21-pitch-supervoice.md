# Pitch za SuperVoice: plan izvršenja

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pripremiti sve za sastanak sa SuperVoice-om. To su četiri isporuke:
- prezentacija sa pravim screenshotovima;
- tri demo naloga za publiku;
- pismo o namerama;
- šalabahter.

**Architecture:**
- **Demo nalozi.** Jedina promena u kodu je `seedDemoGuests`. Ona čita goste iz env promenljive `DEMO_GUESTS` (JSON), pa prava imena nikad ne ulaze u repo. Gosti imaju email na `@bandmatch.test`, tako da ih postojeći `unseedDemo` briše.
- **Screenshotovi** se prave Playwright skriptom nad lokalnom Docker bazom sa demo podacima.
- **Prezentacija** je Artifact napravljen iz Slides tipa (preuzima se kao .pptx ili PDF).
- **Pismo i šalabahter** su dokumenti. Pismo mora da se štampa i potpiše.

**Tech Stack:** Next.js 15, Prisma 7, zod, Playwright (`channel: "chrome"`), Docker Postgres, Artifact Slides tip.

**Spec:** `docs/superpowers/specs/2026-10-19-pitch-supervoice-design.md`. Istraživanje sa izvorima je u `docs/strategy/2026-10-19-istrazivanje-trzista.md`.

## Global Constraints

- **Jezik:** sav tekst je na srpskom, latinicom, sa dijakriticima, i persira se informalno („ti“) kao u aplikaciji.
- **Prava imena:** imena publike i njihovi linkovi ne ulaze u git. Dolaze samo iz `DEMO_GUESTS` ili iz lokalnog fajla van repoa.
- **Snimci:** nikakav AI ili lažni snimak stvarne osobe. Na profilima su samo snimci sa javnih nastupa koje dostavi vlasnik.
- **Brojke:** samo proverene brojke, uz izvor iz istraživanja. Cene na slajdu nose oznaku „orijentaciono“.
- **Nove funkcije:** nema ih u aplikaciji. Studio, rezervacije, probni čas i audicije postoje samo na slajdu „Sledeći korak“, kao plan.
- **Škola instrumenata:** nikakva obećanja. Koristi za školu se tiču samo pevanja i produkcije.
- **Baza:** ne čitati i ne koristiti Neon bazu iz `apps/web/.env`. Za lokalni rad koristiti Docker Postgres (`bandmatch-pg-local`, port 55432, baza `bandmatch_demo`). `.env` se premesti u `.env.neon-backup`, a na kraju se obavezno vrati.
- **Vizuelna provera:** UI i slajdovi se proveravaju screenshotovima u Google Chrome-u, na telefonu i desktopu.
- **Git:**
  - Grana je `docs/pitch-supervoice`.
  - Komitovi se završavaju sa `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Push ide samo na Beeutifull/bandmatch.
  - PR opis nema „Generated with Claude Code“ footer.

## Review Focus

1. **`DEMO_GUESTS` nije postavljen ili je neispravan JSON.** Server se podiže normalno, gosti se preskaču i loguje se jedna linija. Boot ne sme da padne.
2. **Email gosta ne završava na `@bandmatch.test`.** Takav gost se odbija, jer ga `unseedDemo` posle demoa ne bi obrisao.
3. **Seed se pokreće ponovo** (`SEED_DEMO` ostao uključen). Ne nastaju duplikati naloga ni razgovora, a postojeći nalog se ne menja.
4. **Spoljna slika gosta ne može da se učita.** Avatar pada na inicijale. To postojeći `UserAvatar` već radi, pa se samo proverava screenshotom.
5. **Screenshot telefona na slajdu 16:9.** Tekst mora biti čitljiv na TV-u. Telefonski kadrovi idu po dva-tri jedan pored drugog, ne razvučeni.

---

### Task 1: Gosti u demo seedu (`seedDemoGuests`)

**Files:**
- Create: `apps/web/lib/demo-guests.ts`
- Modify: `apps/web/lib/seed-demo-data.ts`. U `seedDemoAll` se poziva `seedDemoGuests` posle `seedDemoSchool`, a pre `seedDemoEvents`. Rezultat dobija polje `guests`.
- Modify: `docs/demo/2026-10-18-demo-vodic.md`, nova sekcija „Nalozi za goste“.
- Test: `apps/web/e2e/demo-guests.spec.ts`. To su čisti Node testovi kroz Playwright runner, bez `page`.

**Interfaces:**
- Produces:
  - `type DemoGuest = { email: string; name: string; password: string; role: "VOCAL" | "GUITAR" | "BEGINNER_DRUMS"; gender: "MALE" | "FEMALE"; city: string; bio: string; image?: string; youtubeUrl?: string }`
  - `parseDemoGuests(raw: string | undefined): { guests: DemoGuest[]; errors: string[] }` u `lib/demo-guests.ts`
  - `seedDemoGuests(prisma: PrismaClient, guests: DemoGuest[]): Promise<number>` u `lib/seed-demo-data.ts`
  - Format env promenljive je `DEMO_GUESTS='[{"email":"suzana@bandmatch.test", ...}]'`.

**Šta znače uloge:**

| Uloga | Instrument | Nivo | Žanrovi | Šta traži (`lookingFor`) |
|---|---|---|---|---|
| `VOCAL` | „Vokal“ | PROFESSIONAL | pop, soul | BAND, TEACHING |
| `GUITAR` | „Električna gitara“ | PROFESSIONAL | rock, pop | BAND, STUDIO_RECORDING |
| `BEGINNER_DRUMS` | „Bubnjevi“ | BEGINNER | rock | JAM_SESSION |

Tačna imena instrumenata i slugove žanrova treba proveriti u `DEMO` nizu i katalogu.

**Šta gost dobija posle seeda:**
- **Dolazni razgovor.**
  - `VOCAL` dobija poruku od demo-2 (Marko, bend „Beogradski Ritam“ traži vokal).
  - `GUITAR` dobija poruku od demo-4 (bubnjar traži gitaristu).
  - `BEGINNER_DRUMS` dobija poruku od demo-13: „Vidim da tek počinješ. Dođi na jam polaznika, niko ne gleda u ritam.“
- **Prijava na jedan postojeći demo događaj** (RSVP na „Jam polaznika i gostiju“).

- [ ] **Step 1: Napiši testove koji padaju** u `e2e/demo-guests.spec.ts`:
  - `parseDemoGuests(undefined)` vraća `{guests: [], errors: []}`.
  - `parseDemoGuests("nije json")` vraća 0 gostiju i 1 grešku.
  - Gost sa emailom `x@gmail.com` se odbija i daje grešku koja sadrži „@bandmatch.test“.
  - Ispravan niz od 3 gosta vraća 3 gosta i 0 grešaka.
  - Gost bez `password` ili sa lozinkom kraćom od 8 znakova se odbija.
  - Nepoznat `role` se odbija.
  - Neispravan `youtubeUrl` (koristiti postojeći validator iz `lib/validators.ts`) se odbija.

- [ ] **Step 2: Pokreni testove i proveri da padaju.**
  Run: `cd apps/web && pnpm exec playwright test e2e/demo-guests.spec.ts --project=<project bez auth setup-a>`
  Expected: FAIL, modul `@/lib/demo-guests` ne postoji. Ako svi projekti zavise od auth setup-a, dodaj test u postojeći projekat bez zavisnosti ili koristi `--no-deps`.

- [ ] **Step 3: Implementiraj `parseDemoGuests`.**
  Koristi zod šemu po gostu i odbacuje samo neispravne goste, uz grešku za svakog. Ispravne zadržava.

- [ ] **Step 4: Pokreni testove i proveri da prolaze.** Isti run, expected PASS.

- [ ] **Step 5: Implementiraj `seedDemoGuests`.**
  - Gost čiji email već postoji se preskače (Review Focus 3).
  - Lozinka se hešira bcrypt-om sa cost 10.
  - `emailVerified` i `onboardingCompletedAt` se postavljaju na sada.
  - `youtubeUrl` ide u `MusicianProfile.youtubeUrl`, a `youtubePublic` je true.
  - Razgovor koristi istu proveru „par već ima razgovor“ kao `seedDemoConversations`.

  U `seedDemoAll`:
  - `const { guests, errors } = parseDemoGuests(process.env.DEMO_GUESTS)`;
  - svaka greška se loguje sa `console.warn("[seed-demo] gost preskočen:", e)` (Review Focus 1).

- [ ] **Step 6: Integraciona provera na lokalnoj bazi.**
  1. Pokreni Docker Postgres, zameni `.env`, pa pokreni `pnpm seed:demo` sa `DEMO_GUESTS` koji sadrži 3 izmišljena gosta (npr. „Test Pevačica“). Prava imena se ne koriste u testu.
  2. Pokreni ponovo. Expected: log `guests: 0` i nema duplih razgovora (`select count(*) from conversations` je isti).
  3. Pokreni `pnpm unseed:demo`. Expected: gosti su obrisani.
  4. Pokreni seed bez `DEMO_GUESTS`. Expected: nema greške.

- [ ] **Step 7: Vizuelna provera u Chrome-u.**
  - Prijavi se kao test gost i proveri dashboard, profil (YouTube i inicijali kad `image` ne radi), poruke i događaj. Proveri na telefonu (390×844) i desktopu.
  - Pokreni `pnpm exec biome check ./lib/demo-guests.ts ./lib/seed-demo-data.ts`, `pnpm exec tsc --noEmit` i ceo e2e na lokalnoj bazi. Expected: sve zeleno.

- [ ] **Step 8: Dokumentacija i commit.**
  - Dodaj u vodič za demo sekciju „Nalozi za goste“: format `DEMO_GUESTS` sa izmišljenim primerom, postavljanje na Coolify uz `SEED_DEMO=true`, i brisanje (`UNSEED_DEMO`).
  - Commit: `feat(demo): nalozi za goste iz DEMO_GUESTS`.

---

### Task 2: Screenshotovi aplikacije

**Files:**
- Create: `scripts/pitch-screens.cjs` u scratchpad-u. Skript nije deo repoa.
- Output: `docs/pitch/screens/*.png`, komitovani. Na slikama su samo demo podaci, nema pravih imena.

**Interfaces:**
- Consumes: lokalna `bandmatch_demo` baza posle Task 1 (seed sa izmišljenim gostima), dev ili prod server na portu 3200.
- Produces: fajlovi po šablonu `<ekran>-<telefon|laptop>-<svetla|tamna>.png`. Ekrani:
  - `landing`
  - `dashboard`
  - `pretraga`
  - `profil` (demo-1 Jelena, sa bedžom polaznice)
  - `poruke-razgovor`
  - `bend` (otvorena pozicija)
  - `dogadjaji`
  - `dogadjaj-skole`
  - `skola` (`/skola/supervoice`)
  - `admin-skole` (nalog `skola@bandmatch.test`)

  Telefon je 390×844 sa DPR 3, laptop 1440×900 sa DPR 2.

- [ ] **Step 1:** Odaberi temu koja bolje izgleda na projektoru i TV-u. Uslikaj landing i dashboard u obe teme i uporedi ih. Odluka se beleži u commit poruci.
- [ ] **Step 2:** Napiši i pokreni skript. Prijava ide kroz formu za login (lozinka `Demo123!`). Pre slikanja sačekaj `networkidle` i sakrij kursor i toastove.
- [ ] **Step 3:** Pregledaj svaku sliku. Na slici ne sme biti:
  - prazne liste;
  - prekinutog teksta;
  - horizontalnog skrola;
  - engleskih reči;
  - datuma u prošlosti.

  Ponovi seed ako su događaji zastareli.
- [ ] **Step 4:** Commit: `docs(pitch): screenshotovi aplikacije za prezentaciju`.

---

### Task 3: Prezentacija (Artifact, Slides tip)

**Files:**
- Artifact se pravi preko `Artifact` alata. Prvi poziv je `action: "quickstart"`, `intent: "slides"`.
- Lokalna kopija izvora ide gde Slides tip kaže.
- Slike se uploaduju kao asseti.

**Interfaces:**
- Consumes: slike iz Task 2 i brojke iz istraživanja.
- Produces: URL prezentacije, koji se upisuje u vodič za demo.

- [ ] **Step 1:** Pokreni quickstart. Izaberi dizajn sistem koji je najbliži BandMatch-u (ljubičasta `#9d44cc`/`#7c3aed`, zelena `#88cb10`, žuta za školu `#e7c021`). Ako ga nema, uzmi neutralni i prilagodi boje.
- [ ] **Step 2:** Napravi 13 slajdova po redosledu iz spec-a, tačka 1.
  - Tekst je kratak, najviše oko 25 reči po slajdu. Ostalo ide u beleške govornika.
  - Na slajdu 3 je tabela iz istraživanja. Neproverene vrednosti nose oznaku „procena“.
  - Na slajdu 9 su cene: Besplatno / Premium oko 4–5 € / Pro 10–15 €, sa oznakom „orijentaciono“.
  - Na slajdu 10 udeo od 25% je eksplicitno označen kao bonus.
  - Slajd 12 nosi oznaku „Plan“.
  - Beleške govornika su na svakom slajdu.
- [ ] **Step 3:** Proveri prezentaciju u Chrome-u na 1920×1080 i na laptopu 1440×900. Proveri i preuzimanje u .pptx i PDF. Prođi sve slajdove (Review Focus 5).
- [ ] **Step 4:** Upiši URL prezentacije u vodič za demo. Commit: `docs(pitch): link na prezentaciju`.

---

### Task 4: Pismo o namerama

**Files:**
- Create: `docs/pitch/pismo-o-namerama.md` kao izvor.
- Izvoz u .docx ili PDF za štampu, na zahtev vlasnika, kroz Artifact Document tip ili `pandoc` ako postoji.

- [ ] **Step 1:** Napiši nacrt na 1–2 strane. Sadržaj:
  - **Na vrhu:** napomena „Nacrt, pre potpisivanja dati pravniku na pregled“.
  - **Strane:**
    - Nemanja Cvetojević, fizičko lice, uz polja za JMBG i adresu;
    - SuperVoice, uz polja za pravni naziv, PIB, MB i zastupnika.
  - **Predmet:** pilot saradnja na promociji platforme BandMatch.
  - **Trajanje:** jedan semestar, sa poljem za datume.
  - **Obaveze BandMatch-a:**
    - premium za polaznike;
    - 25% od pretplata korisnika koji su došli preko koda ili linka škole, u trajanju od 24 meseca;
    - status osnivačkog partnera i ekskluzivnost od 12 meseci;
    - stranica škole i admin panel.
  - **Obaveze škole:**
    - kodovi svim polaznicima;
    - 2–4 objave mesečno;
    - jedan događaj mesečno;
    - pominjanje na upisima i audicijama.
  - **Ciljevi pilota (KPI):** vrednosti iz spec-a.
  - **Opšte odredbe:**
    - pismo nije obavezujuće, osim poverljivosti;
    - posle pilota obe strane odlučuju o ugovoru od 12 meseci;
    - nema troškova za školu.
  - **Na dnu:** potpisi i datum.
- [ ] **Step 2:** Pročitaj tekst i proveri da se svaka brojka poklapa sa spec-om i slajdom 10.
- [ ] **Step 3:** Commit: `docs(pitch): nacrt pisma o namerama`.

---

### Task 5: Šalabahter i kartice za pristup

**Files:**
- Create: `docs/pitch/salabahter.md`.
- Create: kartice za pristup kao HTML za štampu, **samo lokalno u scratchpad-u**. Sadrže lozinke i prava imena, pa ne idu u git i ne objavljuju se kao Artifact.

- [ ] **Step 1:** Napiši šalabahter na jednoj strani.
  - **Tri pitanja** iz spec-a.
  - **Odgovori na prigovore:**
    - **Cena:** semestar košta oko 1.000 €, Pro oko 10–15 €, a polaznici imaju premium besplatno.
    - **„Naši polaznici nisu u bendovima“:** pevači su ono što bendovi traže.
    - **Ime BandMatch:** u Srbiji ga niko ne koristi, a žig je u proveri.
    - **„Šta ako ne uspe“:** pilot je bez troška i bez obaveze.
  - **Tok demoa** u 5 koraka za svaki nalog.
  - **Šta ne raditi:**
    - ne praviti nove naloge uživo;
    - ne raditi redeploy.
- [ ] **Step 2:** Napravi generator kartica u scratchpad-u. Čita isti JSON kao `DEMO_GUESTS` i pravi A4 sa 4 kartice: tri gosta plus nalog škole. Svaka kartica ima link, email, lozinku i QR kod ka linku za prijavu. QR se pravi lokalno, bez slanja podataka spoljnim servisima.
- [ ] **Step 3:** Proveri pregled za štampu u Chrome-u (A4, ništa ne prelazi na drugu stranu). Prave podatke tek kasnije unosi vlasnik.
- [ ] **Step 4:** Commit samo za šalabahter: `docs(pitch): šalabahter za sastanak`.

---

### Task 6: Završna provera i PR

- [ ] **Step 1:** Prođi ceo tok sastanka na lokalnoj bazi kao proba:
  - prezentacija;
  - prijava tri test gosta sa telefona i laptopa;
  - nalog škole.

  Zabeleži sve što zapne.
- [ ] **Step 2:** Pokreni ceo e2e lokalno. Expected: sve prolazi, uključujući `demo-guests.spec.ts`.
- [ ] **Step 3:** Vrati okruženje u početno stanje:
  - vrati `.env` iz `.env.neon-backup` i proveri da je u njemu Neon;
  - ugasi Docker kontejner;
  - obriši privremeni playwright config;
  - ugasi servere.
- [ ] **Step 4:** Uradi push grane i otvori PR prema main-u (pravila za gh nalog su u memoriji projekta). Merge tek kad vlasnik kaže.
