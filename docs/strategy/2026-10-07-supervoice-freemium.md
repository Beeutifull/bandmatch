# BandMatch iz ugla SuperVoice-a — freemium model i nove funkcije

**Datum:** 2026-10-07
**Status:** predlog za razgovor sa SuperVoice & Peg Art studiom, ništa nije odlučeno
**Povezano:** [`../superpowers/specs/2026-04-12-competitive-analysis.md`](../superpowers/specs/2026-04-12-competitive-analysis.md), [`../superpowers/specs/2026-10-07-admin-panel-analiza.md`](../superpowers/specs/2026-10-07-admin-panel-analiza.md)

---

## 1. Kontekst

SuperVoice je škola pevanja u Beogradu (Bulevar despota Stefana 34) koja radi oko deset godina. Osnivači su Suzana Branković, vokalna solistkinja i prateća vokalistkinja, i Petar Branković, audio i video producent i gitarista. Uz školu rade **Peg Art studio** za snimanje i produkciju. Prema materijalima iz brainstorminga, imaju 7 programa i jedini su sertifikovani Steinberg centar u Srbiji. Imaju aktivan Instagram.

Ideja: SuperVoice promoviše BandMatch kao **svoj proizvod**, pored škole i studija.

## 2. Kako SuperVoice treba da gleda na aplikaciju

**Aplikacija nije primarni izvor prihoda, nego kanal za nove klijente.** Pretplate na srpskom tržištu donose male iznose. Pravi novac je u novim polaznicima škole i u satima u Peg Art studiju. Freemium zato treba postaviti tako da:

- besplatni deo puni bazu,
- plaćeni deo vodi ljude ka školi i studiju.

### Krug koji treba da se zatvori

1. Muzičar napravi profil i nađe bend.
2. Bend zakaže probe i snimi demo u Peg Art studiju.
3. Pevač iz benda shvati da mu treba tehnika i upiše SuperVoice.
4. Snimak i priča završe na SuperVoice Instagramu.
5. Instagram dovodi nove muzičare u aplikaciju.

### Brendiranje

Ako aplikacija izgleda kao čisto SuperVoice proizvod, druge škole je neće preporučivati, a muzičari iz konkurentskih škola mogu da je izbegavaju.

**Preporuka:** „BandMatch by SuperVoice & Peg Art“, a ne potpuni rebrend. Škola dobija zasluge i vidljivost, a platforma ostaje otvorena za sve.

## 3. Freemium model

**Glavno pravilo:** poruke i matching se nikad ne naplaćuju. To je glavna prednost nad BandMix-om, koji naplaćuje slanje poruka. Plaćaju se vidljivost, profesionalni alati i popusti.

| Nivo | Šta dobija | Okvirna cena |
|---|---|---|
| **Besplatno** | Profil, matching, pretraga, chat, događaji, bend, nekoliko snimaka | 0 |
| **Pro muzičar** | Neograničeni snimci, javni EPK sa sopstvenim linkom, uvid u to ko je gledao profil, isticanje u pretrazi, popust u Peg Art studiju | 490–790 RSD mesečno |
| **Pro bend** | Istaknut oglas za člana koji fali, kalendar proba, EPK benda, forma za booking | 990–1.490 RSD mesečno |
| **Polaznici SuperVoice-a** | Pro uključen u školarinu dok traju časovi | U okviru školarine |
| **Partneri** | Druge škole, sale za probe i klubovi plaćaju listing i objave audicija | Mesečno ili po objavi |

Cene su okvirne i treba ih proveriti sa SuperVoice-om i na malom uzorku korisnika.

### Zašto baš ovako

- **Popust u studiju je najjači argument za Pro.** Ako Pro donosi popust na Peg Art sate, pretplata se isplati već posle jednog snimanja. Korisnik to vidi kao uštedu, a ne kao trošak.
- **Pro uključen u školarinu čuva polaznike.** Kad polaznik prestane da ide na časove, gubi bedž i Pro. To je tih razlog da nastavi školu.
- **Jednokratna plaćanja bolje odgovaraju lokalnom tržištu.** Primeri: isticanje oglasa na 7 dana, plaćeni stručni komentar na snimak. Ljudi ovde lakše plate jednom nego mesečno.
- **Pro ne treba uvoditi odmah.** Isticanje u pretrazi ne vredi ništa dok je baza prazna.

### Rizici

- **Naplata:** koliko znamo, Stripe ne podržava firme registrovane u Srbiji. Pre finalizacije modela treba proveriti domaće payment gateway-e.
- **Vlasništvo i podela prihoda:** treba dogovoriti ko je vlasnik platforme i kako se deli prihod. To utiče na brendiranje i na otvorenost prema konkurentskim školama.
- **Školska verifikacija trenutno nije sigurna.** Bilo ko može da izmisli kod i dobije SuperVoice bedž. Mora se popraviti pre nego što bedž počne da znači nešto u modelu. Vidi analizu admin panela.

## 4. Nove funkcije iz ugla SuperVoice-a

Poređane po tome koliko direktno donose novac.

1. **Zakazivanje Peg Art studija u aplikaciji.** Kalendar slobodnih termina i gotovi paketi, npr. demo od tri pesme za bend. Najkraći put od matcha do prihoda.
2. **Ponuda u pravom trenutku.** Kad bend popuni sve pozicije, aplikacija nudi demo paket. Isto važi kad muzičar postavi prvi snimak sa telefona.
3. **Booking pevača za događaje.** Klijenti traže pevača ili prateće vokale za svadbu, proslavu ili korporativni događaj, a platforma uzima proviziju. Osnivačica je prateća vokalistkinja, pa škola ima i ugled i bazu pevača. Verovatno najveće tržište od svih ovde navedenih.
4. **Plaćeni stručni komentar na snimak.** Korisnik pošalje snimak i dobije video komentar profesora. Ujedno je besplatna proba nastave i ulaz u školu.
5. **Kartice za deljenje na Instagramu.** Profil, nov match ili nov bend jednim klikom postaje story u SuperVoice stilu.
6. **Izazovi i „muzičar meseca“.** Mesečni vokalni izazov; pobednik dobija besplatno snimanje i objavu na Instagramu.
7. **Jam sesije i open mic u prostoru škole.** Funkcija događaja već postoji. Offline zajednicu globalni konkurenti ne mogu da kopiraju.
8. **Kursevi produkcije.** Steinberg sertifikat čini producente na platformi prirodnom publikom za Cubase kurseve.
9. **Priče o uspehu.** Već na listi visokog prioriteta iz analize konkurencije. Sa studiom koji snima i Instagramom koji širi, materijal nastaje sam.

## 5. Redosled

| Faza | Šta | Cilj |
|---|---|---|
| Prva tri meseca | Sve besplatno. Zakazivanje studija, kartice za Instagram, jam sesije, popravka školske verifikacije | Baza i aktivnost |
| Kad baza oživi | Pro nivoi, jednokratno isticanje, stručni komentar na snimak | Prvi prihod iz aplikacije |
| Posle toga | Booking pevača, paketi za druge škole i studije | Skaliranje |

## Izvori

- [Muzički studio Super Voice & Pegart Studio, PlanPlus](https://www.planplus.rs/muzici-studio-super-voice-pegart-studio/100148)
- [Škola pevanja SuperVoice održala koncert, Nova.rs](https://nova.rs/zabava/showbiz/skola-pevanja-supervoice-odrzala-koncert-uz-pomoc-popularnih-pevaca/)
