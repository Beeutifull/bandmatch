# Šalabahter za sastanak sa SuperVoice-om

Ovo je samo za tebe i ne pokazuje se publici. Prisutni su Suzana Branković (direktorka, peva), Petar Branković (direktor, gitara) i Luka (menadžer).

## Tri pitanja (posle slajda 8)

1. „Šta vam je danas najteže: da popunite semestar, da zadržite polaznike ili da popunite studio?“ U zavisnosti od odgovora, naglasi:
   - **upis:** novi polaznici, prijave na audiciju sa snimkom;
   - **zadržavanje:** polaznik koji nađe bend nastavlja časove;
   - **studio:** Pro popust i rezervacije u planu.
2. „Koliko polaznika imate po semestru?“ Prema odgovoru prilagodi ciljeve 60% i 150.
3. „Kako polaznici danas dolaze do vas?“ Ako kažu Instagram ili preporuke, objasni da BandMatch postaje još jedan kanal, i to onaj koji ostaje posle semestra.

## Odgovori na prigovore

| Prigovor | Odgovor |
|---|---|
| „Skupo je“ ili „ko će to da plaća“ | Polaznici imaju premium besplatno. Pro (10–15 €) je za one koji se ozbiljno bave muzikom. Semestar je oko 1.000 €, a jedan sat sa popustom u Pegartu isplati pretplatu. |
| „Naši polaznici nisu u bendovima“ | Upravo zato. Bendovi mesecima traže pevača, a vi ih imate. Aplikacija ih spaja. |
| „Šta ako ne uspe?“ | Pilot traje jedan semestar, bez troška i bez obaveze. Ako ciljevi nisu ostvareni, svako ide svojim putem. |
| „Koliko mi zarađujemo?“ | Budi iskren: udeo od 25% je bonus i u početku je mali novac. Prava vrednost su vidljivost, novi polaznici i posao za Pegart. Ozbiljna zarada dolazi sa rezervacijama i produkcijom (slajd 12). |
| „Ime BandMatch već postoji negde“ | U Švajcarskoj postoji istoimena platforma. U Srbiji ga niko ne koristi, a žig proveravamo pre ozbiljnog brendiranja. |
| „Ko još ima pristup podacima naših polaznika?“ | Samo škola vidi svoj panel. Polaznik sam odlučuje da unese kod. Pismo o namerama ima tačku o poverljivosti. |
| „Da li radite i sa drugim školama?“ | Ne u Beogradu za pevanje. Ekskluzivnost traje 12 meseci od potpisivanja. |

## Tok demoa (posle slajda 13)

Podeli kartice. Svako se prijavljuje sa svog telefona, a nalog škole otvori na laptopu.

1. **Suzana (vokal):** otvori Poruke. Bend „Beogradski Ritam“ joj piše da traži vokal. Neka odgovori, pa pokaži kako poruka stiže uživo.
2. **Petar (gitara):** Poruke, gde ga bubnjar Nikola traži za rok postavu. Zatim Pretraga: filter po instrumentu i gradu, pa procenat podudaranja.
3. **Luka (bubnjar početnik):** poziv na jam polaznika. Otvori Događaje, „Jam polaznika i gostiju“, gde je već prijavljen.
4. **Nalog škole na laptopu:** Moja škola, statistika, napravi jedan kod. Neka neko od njih unese kod na `/skola/supervoice` i dobije bedž.
5. **Javna stranica škole** `/skola/supervoice`: polaznici, programi, događaji.

## Šta ne raditi

- Ne praviti nove naloge uživo (registracija nije deo demoa).
- Ne raditi redeploy na Coolify-ju posle pripreme podataka.
- Ne obećavati školu instrumenata ni funkcije sa slajda 12 kao da postoje.
- Ne navoditi broj članova Facebook grupa niti druge brojke koje nismo proverili.

## Posle demoa

- Daj pismo o namerama (odštampano u dva primerka, `docs/pitch/pismo-o-namerama.docx`). Pre toga ga pogledaj sa pravnikom.
- Dogovori datum početka pilota (početak semestra).
- Zatraži da potvrde broj pratilaca i da daju snimke za profile, ako ih već nisi dobio.

## Kartice za pristup

Napravi ih iz istog JSON-a koji ide u `DEMO_GUESTS`. Ne čuvaj ga u gitu, jer folder `docs/pitch/kartice/` ignoriše `.json`, `.html` i `.pdf`.

```bash
python3 -m pip install --target /tmp/qrlib "qrcode==7.4.2"
PYTHONPATH=/tmp/qrlib python3 docs/pitch/kartice/napravi-kartice.py docs/pitch/kartice/gosti.json https://<adresa-aplikacije> docs/pitch/kartice/kartice.html
```

Otvori `kartice.html` u Chrome-u, pa Print, A4. Četiri kartice staju na jednu stranu i sečeš ih po isprekidanoj liniji.
