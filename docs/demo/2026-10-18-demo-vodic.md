# Demo vodič: BandMatch za SuperVoice

Demo traje 5 do 7 minuta i prikazuje se na telefonu i na laptopu. Priča ide ovim redom: muzičar nalazi ljude i bend, škola izdaje kodove polaznicima, a admin vidi rast.

## Nalozi

Svi demo nalozi imaju lozinku `Demo123!`.

| Uloga | Nalog | Šta pokazuje |
|---|---|---|
| Muzičar, glavna persona | `demo-1@bandmatch.test` (Jelena Kovačević, vokal, Beograd) | Dashboard, preporuke, bedž SuperVoice-a, poruke, obaveštenja, sačuvani profili |
| Muzičar bez bedža | `demo-2@bandmatch.test` (Marko Ilić) | Unosi kod na stranici škole |
| Osoblje škole | `skola@bandmatch.test` (SuperVoice tim) | „Moja škola“: statistika, pravljenje kodova, polaznici |
| Super admin | nalog iz `ADMIN_EMAILS` | Analitika i škole |

Ako se kod jednom iskoristi, za sledeću probu treba muzičar bez bedža. Bedž se ukida na stranici škole u adminu („Ukini“).

## Prezentacija

Prezentacija za sastanak sa SuperVoice-om nalazi se na https://claude.ai/artifact/3oLZ3vDX3M4yv9Tup7nJ5q. Iz nje može da se preuzme PowerPoint ili PDF, a uz svaki slajd postoje beleške za govor. Kopija izvora je u `docs/pitch/deck/`.

## Nalozi za goste

Publika (npr. vlasnici škole) dobija svoje naloge, sa svojim imenom. Prava imena se ne upisuju u kod, nego u env promenljivu `DEMO_GUESTS` na Coolify-ju, zajedno sa `SEED_DEMO=true`:

```json
[
  {"email":"ana@bandmatch.test","name":"Ana Primer","password":"NekaLozinka1","role":"VOCAL","gender":"FEMALE","city":"Beograd","bio":"Pevam pop i soul.","youtubeUrl":"https://www.youtube.com/watch?v=..."},
  {"email":"marko@bandmatch.test","name":"Marko Primer","password":"NekaLozinka1","role":"GUITAR","gender":"MALE","city":"Beograd","bio":"Gitarista i producent."},
  {"email":"luka@bandmatch.test","name":"Luka Primer","password":"NekaLozinka1","role":"BEGINNER_DRUMS","gender":"MALE","city":"Beograd","bio":"Tek počinjem."}
]
```

**Pravila:**
- Email mora da se završava na `@bandmatch.test`, inače se gost preskače. Tako ih brisanje demo podataka uklanja.
- Lozinka mora imati najmanje 8 znakova.
- `role` je jedno od `VOCAL`, `GUITAR` ili `BEGINNER_DRUMS`.
- `image` i `youtubeUrl` nisu obavezni. Moraju biti `https://` linkovi. Bez slike se prikazuju inicijali.

**Šta svaki gost dobija:**
- profil po ulozi;
- dve showcase slike;
- jednu poruku od demo muzičara (vokal od Marka iz „Beogradskog Ritma“, gitarista od bubnjara Nikole, bubnjar početnik od Jovane);
- dolazak na „Jam polaznika i gostiju“.

**Brza prijava (QR):** `/prijava?email=<email>&lozinka=<lozinka>` popunjava formu, ali samo za `@bandmatch.test` naloge. Link pravi `docs/pitch/kartice/napravi-kartice.py`.

**Snimci kasnije:** prijavi se kao gost i nalepi YouTube link u profil. Ne treba ponovo pokretati seed.

**Ponovno pokretanje:** postojeći nalog se ne menja. Ako treba promeniti ime ili lozinku, prvo obriši demo podatke (`UNSEED_DEMO`), pa ponovo pokreni seed.

**Neispravan unos:** server se normalno podiže, a u logu stoji `[seed-demo] gost preskočen: ...`.

## Redosled

1. **Landing, telefon, odjavljen (45 s).** Polako skroluj: video, mreža portreta, tri koraka.
2. **Prijava kao Jelena, laptop, dashboard (1 min).** Dobrodošlica, preporučeni muzičari sa procentom podudaranja, otvoreni čas pevanja ove nedelje i bendovi kojima treba vokal.
3. **Bend „Beogradski Ritam“ (30 s).** Traži vokal, hitno. Zatim Poruke i razgovor sa Markom („Možemo da zakažemo probu?“).
4. **Profil drugog muzičara, npr. Vukašina (45 s).** Raščlanjeno podudaranje (žanrovi, lokacija, instrumenti) je najjači trenutak proizvoda.
5. **Telefon: pretraga (30 s).** Filteri, tab Bendovi, donja navigacija i meni „Više“.
6. **Tok škole (1,5 min).** Kao `skola@bandmatch.test` na laptopu otvori Moja škola, pokaži statistiku i napravi kod. Na telefonu, kao `demo-2`, otvori `/skola/supervoice`, klikni „Unesi kod“ i unesi ga. Polaznik dobija bedž, pojavljuje se na listi i dobija obaveštenje.
7. **Super admin, Analitika, tamna tema (1 min).** Rast, aktivacioni levak, ponuda i potražnja po instrumentima, tabela škola partnera.

## Izbegavati

- Uživo registraciju: traži potvrdu emaila.
- Google i Facebook prijavu, osim ako su ključevi podešeni. Bez ključeva se dugmad ne prikazuju.
- Izmenu profila i admin stranice Prijave i Dnevnik akcija: ispravne su, ali prazne ili tehničke.

## Pre demoa

- U super admin panelu (Škole → SuperVoice → izmena) proveri opis škole. Stari opis sa produkcije pominje „7 programa“ i „jedini Steinberg centar“, a to nismo proverili. Predlog: „Škola pevanja i audio produkcije u Beogradu, od 2013. Svaki semestar se završava javnim koncertom, a u sastavu škole je studio Pegart.“

- [ ] Deploy poslednjeg `main`-a. Migracije se primenjuju same tokom build-a.
- [ ] Demo podaci: u Coolify-ju postavi `SEED_DEMO=true`, restartuj, pa vrati na `false`. Seed je idempotentan. Dodaje SuperVoice polaznike i nalog osoblja, sačuvane profile i obaveštenja. Događaje koji su prošli pomera u naredne dve nedelje.
- [ ] **Ne radi redeploy posle pripreme podataka** dok fajlovi nisu na trajnom volumenu. Uploadovani avatari i snimci su na disku kontejnera i nestaju sa novim kontejnerom. U Coolify-ju dodaj Persistent Storage za `/repo/apps/web/uploads`.
- [ ] Otvori svaku stranicu iz redosleda jednom pre početka, da keš bude topao.
- [ ] Telefon u svetloj, laptop u tamnoj temi. Proveri da je uključen zvuk notifikacija, ako ga koristiš.
- [ ] Generalna proba: `pnpm --filter web exec playwright test e2e/demo-flow.spec.ts` na lokalnoj bazi sa seed-om.

## Uklanjanje demo podataka

`UNSEED_DEMO=true` i restart (ili `pnpm --filter web unseed:demo`). Briše sve `@bandmatch.test` naloge i njihove podatke, pravi korisnici ostaju.
