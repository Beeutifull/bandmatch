# Plan ručnog QA pred demo za SuperVoice (12. novembar 2026)

Cilj je da se pre sastanka zna šta u aplikaciji ne radi, poređano po tome koliko bi smetalo na demou. Ovaj plan ne obuhvata popravke: one se dogovaraju posebno, posle nalaza.

Merilo: stranac prvi put ulazi sam, na svom telefonu, bez objašnjenja, i ništa mu ne puca.

## Dva koloseka

Testiranje se deli na dva mesta, jer živa verzija sada sadrži pripremljene podatke za demo i ne sme da se isprlja.

| | Kolosek A: lokalna kopija | Kolosek B: živa verzija |
|---|---|---|
| Adresa | `http://localhost:3200` | `https://bandmatch.heytable.io` |
| Baza | nova, prazna Postgres baza u Dockeru, samo za ovaj QA | prava baza, ne dira se osim navedenog |
| Šta se radi | sve što menja ili briše podatke | čitanje svuda, pisanje samo na `demo-1` i `demo-2` |
| Zašto | greška ovde ne košta ništa | jedino ovde se vidi šta će gosti stvarno videti |

Kod je isti na oba mesta: PR #10 je spojen u `main` 11. novembra, pa lokalna kopija sa `main` grane odgovara živoj verziji.

## Pravila za živu verziju

1. Nalozi gostiju se samo otvaraju. Njihov razgovor u Porukama se ne otvara, jer bi poruka postala pročitana i sutra ne bi bilo bedža „1 nova poruka".
2. Nema poruka, pozivnica ni prijava prema pravim korisnicima. Sve dvostrane radnje idu samo između `demo-1` i `demo-2`.
3. Nema registracije ni resetovanja lozinke, jer šalju prave email-ove.
4. Nema brisanja, banovanja ni izmena u admin panelu.
5. Sve što se upiše beleži se u odeljku „Tragovi na živoj verziji" i na kraju se vraća u početno stanje.
6. Nema novog deploya bez izričitog dogovora.

## Korak 0: priprema lokalne kopije

- Nova Postgres baza u Dockeru na slobodnom portu, sa posebnim imenom kontejnera.
- `DATABASE_URL` se zadaje u komandi, a fajl `apps/web/.env` se ne menja. Tako nema šanse da lokalni test ode na pravu bazu. Pre prve komande se proverava da adresa baze pokazuje na `localhost`.
- Slanje email-ova se isključuje ili preusmerava u log. Kako to tačno radi u kodu proverava se pre pokretanja.
- Migracije, osnovni seed, pa demo seed sa tri izmišljena gosta.
- Server na portu 3200, jer su 3000 i 3100 često zauzeti.

## Korak 1: automatski testovi (širina)

Postojeći Playwright paket (`auth`, `bands`, `events`, `messages`, `search`, `schools`, `admin`, `validation`, `regression`, `demo-flow`) pušta se nad lokalnom kopijom. Svaki pad se ručno ponavlja, da se razdvoji prava greška od nestabilnog testa.

## Korak 2: ručni prolazak po tokovima (kolosek A)

Svaki tok se radi na laptopu (1440 px, tamna tema) i na telefonu (390 px, svetla tema), u pravom Chrome-u. Za svaku stranicu se gleda i konzola pregledača.

| # | Tok | Šta se proverava |
|---|---|---|
| 1 | Landing, odjavljen | video, mreža portreta, tri koraka, dugmad vode gde treba, nema pokidanih slika |
| 2 | Registracija i potvrda email-a | slaba lozinka, zauzet email, ispravan i neispravan link za potvrdu |
| 3 | Onboarding | prazna obavezna polja, prolazak do kraja, ponovna prijava ne vraća u onboarding |
| 4 | Prijava i odjava | pogrešna lozinka, zaštićene stranice traže prijavu, povratak na traženu stranicu, QR link za demo nalog i za običan email |
| 5 | Zaboravljena lozinka | zahtev, link, nova lozinka, stari link više ne važi |
| 6 | Dashboard | preporuke, događaji ove nedelje, bendovi koji traže, bedž nove poruke |
| 7 | Pretraga | svaki filter posebno i u kombinaciji, sortiranje, tab Bendovi, prazan rezultat, procenat podudaranja |
| 8 | Profil drugog muzičara | raščlanjeno podudaranje, snimci, čuvanje profila, slanje poruke, prijava profila |
| 9 | Moj profil, izmena | sva polja, YouTube link, otpremanje slike i snimka, prevelik ili pogrešan fajl |
| 10 | Poruke | nova poruka, stizanje uživo u drugom pregledaču, bedž nepročitanih, dugačak tekst, prazna poruka, emoji i naša slova |
| 11 | Bendovi | pravljenje, upravljanje, pozivnica, prihvatanje i odbijanje, napuštanje, traži se član |
| 12 | Događaji | pravljenje, vreme i datum (vremenska zona), prijava i odjava dolaska, filteri, stranica događaja |
| 13 | Sačuvano | dodavanje i uklanjanje, prazno stanje |
| 14 | Obaveštenja | zvonce, tekstovi i padeži, klik vodi na pravo mesto, označavanje kao pročitano |
| 15 | Podešavanja | promena lozinke, promena email-a, tema, brisanje naloga |
| 16 | Stranica škole i kodovi | javna stranica, pravljenje koda, unos ispravnog, iskorišćenog i izmišljenog koda, bedž, obaveštenje |
| 17 | Panel škole | statistika, lista kodova, lista polaznika, „Ukini" |
| 18 | Super admin | analitika, korisnici, prijave, dnevnik akcija, škole, banovanje i stranica `/banovan` |
| 19 | Greške i ivice | nepostojeća adresa, tuđi resurs po adresi (npr. tuđe upravljanje bendom), dupli klik na dugme, povratak nazad posle slanja forme |

## Korak 3: pogled sa telefona (kolosek A)

Poseban prolazak samo u veličini telefona kroz tokove 1, 4, 6, 7, 8, 10, 12 i 16, jer će gosti aplikaciju držati u ruci:

- donja navigacija i meni „Više";
- nema horizontalnog skrolovanja ni teksta koji izlazi iz kartice;
- tastatura ne prekriva polje za poruku ni dugme za slanje;
- dugmad su dovoljno velika za prst;
- tamna tema na telefonu, svetla na laptopu (obrnuto od plana demoa), kao brza provera kontrasta.

## Korak 4: živa verzija (kolosek B)

1. Ponavljanje provere prijave za svih šest naloga i QR linka.
2. Tok iz šalabahtera, korak po korak, do granice koju pravila dozvoljavaju.
3. Poruka uživo između `demo-1` i `demo-2` u dva pregledača: stiže li bez osvežavanja i koliko brzo.
4. Nalog škole pravi jedan kod, `demo-2` ga unosi na `/skola/supervoice` i dobija bedž.
5. Brzina: vreme do prikaza glavnog sadržaja za dashboard, pretragu, poruke i događaje, uz usporenu mrežu („Fast 4G").
6. Prvi utisak gosta: šta svaki od tri naloga vidi na prvom ekranu i da li u preporukama ili pretrazi ima nečeg neprijatnog (probni nalozi, prazni profili, nalozi bez slike).
7. Izgled linka kad se podeli u Viber-u ili WhatsApp-u (naslov, opis, slika).

## Šta ovaj QA ne pokriva

- Pravi uređaj. Chrome u veličini telefona nije iPhone ni Safari. Skeniranje QR koda, ponašanje tastature i čuvanje lozinke proveravaju se sutra ujutru na pravom telefonu, preko mobilnog interneta.
- Opterećenje sa mnogo korisnika odjednom.
- Google i Facebook prijavu, osim provere da se dugmad ne prikazuju ako ključevi nisu podešeni.
- Bezbednosni pregled (rađen je u četiri prolaza u oktobru).

## Kako se beleže nalazi

Svaki nalaz dobija: gde se desilo, korake za ponavljanje, očekivano i dobijeno, snimak ekrana, i jednu od tri oznake.

| Oznaka | Značenje | Šta sledi |
|---|---|---|
| Blokira demo | puca na putu iz šalabahtera ili na prvom ekranu gosta | predlog popravke odmah |
| Vidljivo na demou | gost može da naleti dok sam istražuje | popravka ako je mala, inače zaobilazak u šalabahteru |
| Posle demoa | sve ostalo | ide na spisak, ne dira se sada |

Nalazi se upisuju u ovaj fajl, u odeljak ispod, kako pristižu.

## Tragovi na živoj verziji

Popunjava se tokom koraka 4.

| Šta je upisano | Kojim nalogom | Kako se vraća | Vraćeno |
|---|---|---|---|
| Dve poruke u razgovoru Marko Ilić → Jelena Kovačević („Može proba u četvrtak u 19h?", „Javi kad stigneš 🙂") | `demo-2` | Ne mogu da se obrišu. Tekst je pisan da izgleda prirodno; `demo-1` ih je otvorio, pa su pročitane. | Ostaje |
| Kod `8VF5-SK9Y` (Pop pevanje), iskorišćen | `skola`, `demo-2` | Bedž ukinut u panelu škole. Kod ostaje u listi kao iskorišćen, pa panel pokazuje 6 iskorišćenih kodova i 5 polaznika. | Bedž da, red koda ostaje |
| Obaveštenje „Verifikacija uspešna" | kod `demo-2` | Ne može da se obriše. | Ostaje |

Nalozi gostiju: samo prijava, dashboard, sopstveni profil. Njihov razgovor nije otvaran, bedž „1 nova poruka" je i dalje tu kod sva tri.

## Šta je urađeno

- Automatski paket: 52 od 52 testa prolazi na lokalnoj kopiji. Prvih osam padova bilo je zato što test nalog lokalno nije bio admin.
- Obilazak 34 stranice na laptopu i telefonu, prijavljen i odjavljen: bez prelivanja i bez grešaka u konzoli, osim nalaza 5.
- Ručno, lokalno: poruke uživo, pretraga, registracija, zaboravljena lozinka, izmena profila i slika, stranica događaja, meni „Više".
- Živa verzija: prijava svih šest naloga, QR link, poruka uživo, kod škole do bedža, prvi ekran sva tri gosta, brzina.

Nije rađeno ručno, pokriveno samo automatskim testovima: pravljenje benda i pozivnice, pravljenje događaja do kraja, super admin (banovanje, prijave, dnevnik). Nije rađeno uopšte: promena email-a, brisanje naloga, otpremanje videa, pravi telefon.

## Nalazi

### Blokira demo

**1. Prijava sa telefona ostaje zaglavljena na stranici za prijavu.**
- Gde: živa verzija i lokalni produkcijski build, svaki ekran uži od 1024 px. Na laptopu radi. U razvojnom režimu se ne vidi.
- Koraci: otvori `/prijava` na telefonu (i preko QR linka), unesi ispravne podatke, klikni „Prijavi se".
- Dobijeno: dugme ostaje na „Prijava...", adresa postaje `/prijava?callbackUrl=%2Fdashboard`. Korisnik jeste prijavljen, ali to ne vidi; osvežavanje ga ostavlja na istoj stranici.
- Uzrok: logo u gornjoj traci na telefonu (`components/layout/navbar.tsx:16`) vodi na `/dashboard`. Next.js tu stranicu unapred učita dok je korisnik odjavljen i zapamti preusmerenje na prijavu. Posle prijave `router.push("/dashboard")` u `login-form.tsx` koristi to zapamćeno preusmerenje.
- Ponovljeno: 4 od 4 puta na živoj verziji, 1 od 1 lokalno. Nije provereno na pravom telefonu.
- Dokaz uzroka (lokalni produkcijski build): telefon sa blokiranim učitavanjem `/dashboard` unapred → prijava uspeva; laptop sa nasilno prikazanom trakom za telefon → prijava se zaglavi.
- Popravka (grana `fix/prijava-telefon`, još nije na živoj verziji): posle uspešne prijave `window.location.assign(callbackUrl)` umesto `router.push`. Na buildu sa popravkom prolaze sva četiri ogleda, QR link, povratak na stranicu škole i na `/poruke`, nalog škole, pogrešna lozinka i odbijanje spoljašnje adrese u `callbackUrl`.
- Automatski testovi to ne hvataju jer rade nad razvojnim serverom, koji ne učitava linkove unapred. Nad produkcijskim buildom nekoliko testova pretrage i poruka pada i sa popravkom i bez nje (lokatori nađu dva elementa dok se stranica još dopunjava), pa taj paket trenutno nije pouzdan za produkcijski build.
- Zaobilazak bez deploya, proveren na živoj verziji: link sa dodatkom `&callbackUrl=%2Fporuke` prijavljuje i vodi pravo u Poruke. Pomaže samo za QR kartice, ne i za ručno kucanje na `/prijava`.

### Vidljivo na demou

**2. Opis škole na javnoj stranici je stari.** „7 programa" i „Jedini sertifikovani Steinberg centar u Srbiji". Menja se u admin panelu, bez deploya.

**3. Tekstovi bez kvačica u pretrazi (ispravljeno na grani `fix/prijava-telefon`).** „Pokusajte sa drugim filterima." i „Sledeca" (`components/search/results-grid.tsx:29` i `:92`), „Zanrovi" (`components/search/filter-bar.tsx:221`).

**4. Prvi preporučeni muzičar gostu je nalog bez slike i bez kvačica.** I vokalu i gitaristi je prvi na listi stari probni nalog iz prave baze (61% i 66%), sa inicijalom umesto slike i imenom bez kvačica.

**5. Jedna slika profila se izgubila posle deploya.** `/api/uploads/avatars/f7fb6b29-….jpg` vraća 404 na dashboardu i u pretrazi. Umesto slike se prikazuju inicijali, pa ništa nije pokidano, ali potvrđuje da deploy briše otpremljene fajlove.

**6. Mešani izrazi.** Dijalog za kod kaže „Verifikacija studenta", a svuda drugde je „polaznik". Obaveštenje kaže „Badge je dodat". Podešavanja: „Security emailovi", „match-ove". Stranica događaja: „Prijavite se" (persiranje, ostatak aplikacije je na „ti").

**7. Gost može da obriše svoj nalog ili promeni lozinku.** U Podešavanjima su „Obriši nalog" i promena lozinke dostupni i demo nalozima. Posle toga kartica više ne radi.

### Posle demoa

**8.** `/poruke/<nepostojeći id>` prikazuje sirovu grešku servera („Application error") umesto stranice „Stranica ne postoji" (`Not a participant`).

**9.** Poruka od oko 6.000 znakova vraća HTTP 500 i korisnik ne dobija nikakvu poruku.

**10.** Registracija kaže „Email je već registrovan", pa se može proveriti da li neko ima nalog. Zaboravljena lozinka to ispravno krije.

**11.** Nema `og:title`, `og:description` ni `og:image`. Link podeljen u Viber-u ili WhatsApp-u nema sliku, a sve stranice imaju isti naslov.

**12.** Bočna traka unapred učitava `/__profile__` dok sesija još nije stigla, pa svaka stranica napravi jedan zahtev koji vrati 404. Korisnik to ne vidi.

**13.** Admin deo ima `<main>` unutar `<main>`.

**14.** Panel škole: forma za kodove podrazumevano nudi 10 komada. Za demo treba ručno upisati 1.

**15.** Lokalni razvojni server ostaje bez memorije posle pedesetak stranica (isti problem je već rešavan na CI-ju većim heap-om).

## Drugi krug, veče 11. novembra

Rađeno na lokalnom produkcijskom buildu iza Traefik proxyja (HTTPS, HTTP/2), da se ponaša kao živa verzija.

**16. Nalog škole nije mogao da se odjavi (blokira demo, ispravljeno na grani `fix/qa-pred-demo`).** Admin panel nije imao dugme za odjavu. Super admin je mogao da izađe preko „Nazad u aplikaciju", ali osoblje škole bez muzičarskog profila middleware vraća u `/admin`, pa nije imalo izlaz. Na demou bi laptop ostao zaključan u nalogu škole. Dodato „Odjavi se" u bočnu traku i u mobilnu navigaciju panela; provereno za nalog škole i super admina na oba ekrana.

**17. Link „Moj profil" je privremeno vodio na `__profile__` (ispravljeno na istoj grani).** Dok sesija ne stigne, bočna traka i meni „Više" su imali relativan link ka nepostojećoj stranici, koji je Next unapred učitavao i dobijao 404 na svakoj stranici. Sada privremeno vodi na dashboard. Ovim nestaje i nalaz 12.

**18. Zaglavljene radnje su bile posledica načina testiranja, ne greška produkcije.** Preko običnog HTTP-a na `localhost` dugmad za dolazak na događaj, tab „Bendovi" i srce u pretrazi su se zaglavljivali u otprilike polovini pokušaja ako se pre klika sačeka nekoliko sekundi. Uzrok nije Node (isto na 22 i 25). Iza Traefika sa HTTP/2 isti test prolazi 40 od 40, a na živoj verziji 24 od 24. Jedan izuzetak: na živoj verziji su dugmad za dolazak jednom ostala siva na prvom kliku u veličini telefona (1 od 49 pokušaja ukupno), bez objašnjenja. Posle demoa vredi utvrditi šta drži veze otvorenim, jer korisnik iza proxyja koji spušta vezu na HTTP/1.1 može da naleti na isto.

**20. Radnje i navigacija povremeno ostaju zaglavljene (blokira demo, zaobilaznica na grani `fix/react-zastoj`).** Ispravlja nalaz 18: zastoj nije samo posledica lokalnog testiranja. Potvrđen je i na pravom telefonu na živoj verziji: posle nekoliko promena između „Dolazim", „Možda" i „Ne dolazim" dugmad ostanu siva i više ne reaguju.
- Šta se dešava: server odgovori ispravno, red radnji Next.js-a označi radnju završenom, komponenta dobije odgovor i čak izračuna novo stanje, ali React ga nikad ne prikaže. Nijedan stil, slika ni mrežni zahtev ne visi.
- Uzrok: poznata greška u React-u (facebook/react#35399). Next 15.5.27 nosi ugrađen React `19.2.0-canary-0bdb9206-20250818`, koji je posle uvođenja greške (29. jul 2025), a pre ispravke (facebook/react#35518, januar 2026).
- Učestalost: na živoj verziji oko 1 od 15 klikova u veličini telefona; lokalno preko običnog HTTP-a oko polovine. Pogađa svaku radnju sa `revalidatePath` i povremeno običnu navigaciju.
- Dokaz: kad se zaglavi, bilo koja promena stanja na istom React korenu (isprobano prebacivanjem teme) odmah prikaže ispravno stanje. Pomeranje miša i skrol ne pomažu.
- Zaobilaznica: `components/shared/transition-nudge.tsx` u korenskom rasporedu menja sopstveno stanje na svakih 300 ms dok je kartica vidljiva, što tera React da ponovo proba zaostale tranzicije. Lokalno, u najgorem slučaju: 60 od 60 pokušaja prolazi (pre toga oko 50%).
- Posle demoa: podići Next na verziju čiji React ima ispravku, potvrditi da zastoja nema, pa ukloniti zaobilaznicu.

**19. Sitnice sa telefona, za posle demoa.** Poruke o grešci u onboardingu ostaju crvene i kad se polje ispravi, sve do sledećeg klika na „Napred". Donja navigacija se vidi i tokom onboardinga, a svaki klik na nju vraća na onboarding.

Provereno i ispravno u ovom krugu, na telefonu: zamena naloga na istom uređaju (škola, muzičar, admin) bez tuđih podataka, novi korisnik od registracije do onboardinga, odgovor na poruku i nestajanje bedža, novi razgovor sa tuđeg profila, tabovi profila, čuvanje profila, dolazak na događaj, pravljenje događaja, odbijanje praznih polja pri pravljenju benda.

Dodatni trag na živoj verziji: `demo-2` je na jednom događaju označen kao „Ne dolazim" (ne može da se vrati na „bez odgovora").

## Izmereno na živoj verziji

| | Rezultat |
|---|---|
| Poruka od telefona do laptopa | 82 ms, preko WebSocket veze |
| Bedž nepročitanih | ažurira se bez osvežavanja |
| Kod škole | pravljenje, unos malim slovima, bedž, obaveštenje, lista polaznika: sve radi |
| Izmišljen kod | odbijen uz poruku „Kod ima oblik XXXX-XXXX." |
| Brzina na telefonu, „Fast 4G", bez keša | glavni sadržaj za 430 do 830 ms na svim stranicama |
| Početna stranica | 1,6 MB, ostale oko 400 KB |
| Ograničenje prijava | 10 po nalogu i 30 po adresi na 15 minuta; dovoljno za demo |

## Treći krug, noć 11. na 12. novembar: ceo tok po etapama

Rađeno na lokalnom produkcijskom buildu iza HTTP/2, na laptopu (1440) i telefonu (390, dodir). Svaka radnja koja nešto menja potvrđena je na tri mesta: odmah na ekranu, posle osvežavanja i u bazi. Ključne radnje su ponovljene posle 8 sekundi mirovanja.

| Etapa | Obuhvat | Ishod |
|---|---|---|
| A: nalog | landing, registracija, potvrda email-a, onboarding, prijava i odjava, zaboravljena lozinka, podešavanja, brisanje naloga | glavni put radi; 1 ozbiljna greška i 4 vidljive |
| B: muzičar | dashboard, pretraga (72 provere naspram baze), tuđi profil, izmena profila, slike i video, Sačuvano, obaveštenja | glavni put radi; 5 vidljivih grešaka |
| C: zajedničko | poruke uživo, bendovi i pozivnice, događaji i dolazak (42 promene, 0 zaglavljenih) | 1 ozbiljna greška u porukama uživo, 6 vidljivih |
| D: škola i admin | stranica škole, ceo krug koda, panel škole, super admin, ban, greške i ivice | glavni put radi; 3 mane u onome što gosti gledaju |

### Ispravljeno na grani `fix/qa-etape`

**21. Poruke uživo su povremeno prestajale da stižu.** Tri komponente su pri učitavanju stranice tražile vezu, a svaka je ponovo zvala `connect()` dok je povezivanje još trajalo. Server na dupli zahtev zatvara vezu, a posle ponovnog povezivanja razgovor se nije vraćao u svoju sobu. Lokalno 8 od 32 otvaranja razgovora, na živoj verziji 1 od 28. Posle ispravke 20 od 20.

**22. Link za potvrdu novog email-a je davao grešku servera.** `signOut` je zvan iz renderovanja stranice, gde kolačići ne mogu da se menjaju. Email se ipak menjao.

**23. Ostalo ispravljeno:**
- bedž škole na kartici muzičara u pretrazi i u preporukama;
- tabela kodova u panelu škole na telefonu;
- nalog škole: uklonjen „Nazad u aplikaciju" koji je vraćao na istu stranicu, javna stranica škole bez menija za muzičare i bez ponude „Unesi kod";
- prijava profila sa telefona;
- poruke o grešci na srpskom (ponovljena prijava i recenzija, predug tekst, događaj bez tipa);
- oznaka `[r:…]` u obaveštenju podnosiocu prijave;
- tuđi ili nepostojeći razgovor daje „Stranica ne postoji";
- dugačka reč više ne širi profil;
- srce na dashboardu pamti sačuvane profile;
- dostupni dani u izmeni profila više nisu pomereni za jedan;
- opciona polja profila mogu da se obrišu; link bez `https://` se dopunjava, neispravan se odbija uz poruku;
- poruke viđene uživo više ne ostaju u brojaču nepročitanih; polje za poruku ne gubi fokus; predugačka poruka dobija objašnjenje;
- obaveštenje o pozivnici vodi na stranu sa pozivnicama; popunjen događaj odbija „Dolazim";
- `callbackUrl` odbija i oblike sa obrnutom kosom crtom i tabulatorom;
- podnožje landinga bez linkova ka nepostojećim stranicama, link „Prijavi se" na landingu;
- uklanjanje sa stranice „Sačuvano", pretraga u admin listi korisnika, poruka za fajl koji nije slika, dugme za zatvaranje uvećane slike na telefonu, obaveštenja na ekranu su premeštena na vrh da ne prekrivaju dugmad.

### Ostaje za posle demoa

- Napuštanje benda ne postoji; autor ne može da izmeni ni otkaže događaj, samo da ga obriše.
- Banovani korisnik u otvorenoj sesiji završi na prijavi bez objašnjenja.
- Grad bez kvačica („nis") ne nalazi Niš.
- Direktno otvaranje `/onboarding` sa završenim onboardingom na trenutak prikaže grešku pa otvori dashboard.
- „Pošalji novi link" sa stranice neispravnog linka za potvrdu vodi na stranicu bez dugmeta.
- Svaka promena dolaska šalje autoru događaja novo obaveštenje.
- Ban trajno izbacuje korisnika iz benda i otkazuje njegove događaje i kad se ban skine.

### Nije provereno u ovom krugu

Istekao kod škole, „Sakrij medij", „Sakrij recenziju", „Deaktiviraj školu", „Nova škola", limit od 4 slike i 4 videa, tamna tema po svim stranicama, Google i Facebook prijava, stvarno slanje mejlova, pravi telefon.
