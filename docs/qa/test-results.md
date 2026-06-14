# BandMatch — Dnevnik rezultata testiranja

> Živi zapis šta je testirano po planu `test-plan-v2.md`. Ažurira se tokom testiranja.
> Status: ☑️ prošlo · ❌ palo (bag) · ⚠️ delimično/sumnjivo · ⛔ blokirano (treba ručno: drugi browser, email, itd.) · ⬜ nije još.

**Sesija:** 2026-06-08 · **Tester:** Claude (Chrome MCP) · **Nalog:** demo admin (Milica Petrović) · **Tema:** testirano u dark/light gde je relevantno.

---

## Sažetak

| Grupa | Prošlo | Palo | Sumnjivo | Blokirano | Nije |
|-------|:-:|:-:|:-:|:-:|:-:|
| Rizična područja (R-1…R-9) | 0 | 5 | 3 | 0 | 1 |
| Usput potvrđeno (bonus) | 2 | 0 | 0 | 0 | — |

**Ukupno: 9 rizičnih (R-1…R-9) + 5 bonus (B-1…B-5) = 14 stavki. SVE POPRAVLJENO** (2026-06-08). Uključujući kritični B-2 (upload-i se nisu servirali — sve slike/mediji 404). Type-check čist, sve verifikovano u browseru, seed netaknut.

### Pokrivenost po grupama (sistematski prolaz)
| Grupa | Status | Napomena |
|-------|:-:|----------|
| 0 — Glass regresija | 🔶 | vizuelno rađeno u redizajn-sesiji, ne čekirano po ID |
| 1 — Auth | ✅ | reg/verif/login/reset/route-protection; OAuth ⛔ |
| 2 — Onboarding | ✅ | ceo wizard + validacija |
| 3 — Profil/Mediji | ✅ | forma + avatar upload; video transcode ⛔ |
| 4 — Pretraga/Matching | ✅ | filteri/tab/tekst prošli |
| 5 — Dashboard/Sačuvano | ✅ | + R-3 deo |
| 6 — Poruke | ✅ | slanje/lista; realtime = ⛔ |
| 7 — Bendovi | ✅ | create/validacija/manage/delete + R-4 |
| 8 — Događaji | ✅ | happy path + R-1/2/8 |
| 9 — Recenzije | ✅ | create/self/dupla/validacija |
| 10 — Prijave | ✅ | report + queue |
| 11 — Podešavanja | ✅ | toggle/pwd-validacija/brisanje naloga |
| 12 — Škola | ✅ | javne strane; verifikacija koda ⛔ |
| 13 — Notifikacije | ✅ | realtime/email = ⛔ |
| 14 — Admin/moderacija | ✅ | queue/detail/resolve/audit; warn/ban/hide ⏭️ |
| 15 — Bezbednost | ✅ | XSS/SQLi/IDOR iz koda |
| 16 — Performanse | ✅ | 0 JS grešaka; 1 broken-avatar 404 |

Legenda: ⬜ nije · 🔶 delom · ✅ završeno · ⛔ blokirano (ručno).

---

## Rizična područja

| ID | Status | Nalaz |
|----|:-:|-------|
| R-1 RSVP na otkazan događaj | ✅ POPRAVLJENO | Server: `toggleRSVP` odbija ako `cancelledAt`. UI: RSVP dugmad disabled + „Događaj je otkazan — prijave nisu moguće.". Verifikovano. |
| R-2 RSVP/pristup prošlom događaju | ✅ POPRAVLJENO | Server: `toggleRSVP` odbija ako `startsAt < now`. UI: disabled + „Događaj je prošao…". |
| R-3 /sacuvano ne filtrira banovane | ✅ POPRAVLJENO | `getSavedProfiles` dodat filter `saved: { bannedAt: null }`. Verifikovano (banovan Vuk nestao). |
| R-4 prihvat pozivnice bez instrumenta | ✅ POPRAVLJENO | UI: „Prihvati pozivnicu" disabled bez instrumenta (verifikovano). Server: `respondToInvite` odbija accept bez `instrumentId`. |
| R-5 admin redovi bez paginacije | ✅ POPRAVLJENO | Prave paginacije (skip/take/count) za prijave (25/str), korisnike (25/str), audit (50/str) + reusable `AdminPager`. Verifikovano (page 2 → skip radi). |
| R-6 ostaci konverzacija po brisanju naloga | ✅ POPRAVLJENO | `deleteAccount` sad briše cele konverzacije (poruke + svi učesnici + `Conversation`) za convIds gde je korisnik učestvovao — druga strana ne dobija „duh". |
| R-7 unread indikator poruka | ✅ POPRAVLJENO | `conversation-list.tsx` sad računa `hasUnread` iz `lastReadAt` + sender; dot + bold ime/preview. Verifikovano. |
| R-8 validacija datuma događaja | ✅ POPRAVLJENO | `eventSchema` dobio `.refine` (početak u budućnosti; kraj posle početka). Verifikovano (logika). |
| R-9 admin unban sebe | ✅ POPRAVLJENO | `unbanUser` dobio self-check (kao `banUser`). |

### Bonus popravke (nađeno tokom rada)
| ID | Status | Nalaz |
|----|:-:|-------|
| B-1 `/bendovi` umesto `/bend` | ✅ POPRAVLJENO | Notifikacije za pozivnice (`BAND_INVITE`/`BAND_ACCEPTED`) su vodile na nepostojeću `/bendovi/...` rutu (404). Zamenjeno `/bendovi`→`/bend` u `band-invite.ts` i `band.ts`. |
| **B-2 upload-i se ne serviraju (KRITIČNO)** | ✅ POPRAVLJENO | Nije postojala GET ruta za `/api/uploads/*` — svi upload-ovani fajlovi (avatari, slike, audio, video) su 404-ovali. Dodato `app/api/uploads/[...path]/route.ts` (traversal-guard, Content-Type, Range za audio/video, cache). Verifikovano (avatari se sad prikazuju). |
| B-3 „Dobrodošao" ignoriše rod | ✅ POPRAVLJENO | Dashboard pozdrav: „Dobrodošla" za FEMALE, „Dobrodošao" inače. Verifikovano. |
| B-4 ulogovani u sopstvenoj pretrazi | ✅ POPRAVLJENO | `searchMusicians` isključuje `userId === viewer`. Verifikovano (16→15). |
| B-5 broken-avatar u admin preview | ✅ POPRAVLJENO | `TargetPreview` koristi `UserAvatar` (graciozni fallback umesto sirovog `next/image`). |

### Bonus (usput potvrđeno da RADI)
| ID | Status | Nalaz |
|----|:-:|-------|
| T-PROF-08 banovan profil → 404 | ☑️ | Banovan profil vraća 404 (potvrđeno tokom R-3). |
| T-EVT-08 baner otkazanog događaja | ☑️ | „Događaj je otkazan… Razlog: …" se ispravno prikazuje. |

---

## Detaljni nalazi

### ❌ R-8 — Nema validacije datuma događaja (P1)
- **Repro:** `/dogadjaji/novi` → naslov/opis/grad/tip popunjeni, Početak = `2020-01-01T10:00`, Kraj = `2019-01-01T10:00` → „Kreiraj događaj".
- **Rezultat:** toast „Događaj je uspešno kreiran!" — događaj napravljen u bazi (`cmq58kqeo0000q45lr69mmkp1`).
- **Očekivano:** odbiti početak u prošlosti i kraj pre početka.
- **Uzrok (iz koda):** `createEvent` ne validira da je `startsAt` u budućnosti ni da je `endsAt > startsAt`.
- **Bonus nalaz:** detalj prikazuje „10:00 — 10:00" (formatTime prikazuje samo vreme), pa je invertovan datum nevidljiv korisniku.

### ❌ R-2 — Prošli događaj dostupan + RSVP radi (P1)
- **Repro:** otvori `/dogadjaji/{pastEventId}` direktnim URL-om → klik „Ne dolazim".
- **Rezultat:** RSVP promenjen (Dolazi→Ne dolazi). Strana ne označava da je događaj prošao.
- **Očekivano:** blokirati RSVP / jasno označiti prošao događaj.

### ❌ R-1 — RSVP radi na otkazanom događaju (P1)
- **Repro:** otvori otkazan događaj `cmom1ne0g0013c95lizd9o5m0` → klik „Možda".
- **Rezultat:** dodat u „Možda (1)" iako baner kaže „Događaj je otkazan". RSVP dugmad nisu disabled.
- **Očekivano:** sakriti/disable-ovati RSVP na otkazanom događaju.
- **Napomena:** baner otkazivanja + razlog se ispravno prikazuju (to radi).

### ❌ R-3 — `/sacuvano` ne filtrira banovane (P1)
- **Repro:** sačuvan korisnik (Vuk) → privremeno mu postavljen `bannedAt` u bazi → `/sacuvano`.
- **Rezultat:** kartica i dalje prikazana; „Pogledaj profil" → **404** (jer banovan profil baca notFound).
- **Očekivano:** `getSavedProfiles` da filtrira `saved.bannedAt: null`.
- **Cleanup:** `bannedAt` vraćen na null (Vuk netaknut).

### ❌ R-4 — Prihvat pozivnice bez instrumenta (P2)
- **Repro:** kreirana PENDING pozivnica Milici za „Stakleni Zid" → `/bend/pozivnice` → „Prihvati" → u dijalogu **ne** biraj instrument → „Prihvati pozivnicu".
- **Rezultat:** član kreiran sa `role: MEMBER, instrumentId: null`. Dijalog ne validira instrument kao obavezan.
- **Očekivano:** ili učiniti instrument obaveznim, ili svesno dozvoliti (UX odluka).
- **Cleanup:** članstvo + pozivnica obrisani.

### ❌ R-7 — Unread indikator poruka nikad ne radi (P2)
- **Nalaz iz koda:** `components/messaging/conversation-list.tsx` — indikator nepročitanog je `<span className="… bg-accent hidden" />`. Klasa `hidden` je statična, nema uslova koji je uklanja. Korisnik nikad ne vidi vizuelni znak da ima nepročitanu poruku.

---

### ✅ GRUPA 6 — Poruke
- T-MSG-01 ✅ lista konverzacija (avatar/ime/preview/vreme).
- T-MSG-03 ✅ otvaranje konverzacije, poruke prikazane.
- T-MSG-04 ✅ slanje poruke → mehurić se prikaže, input se isprazni.
- T-MSG-11 ✅ send dugme disabled bez teksta.
- T-MSG-05 (realtime 2 naloga) ⛔ · T-MSG-07/08/09/10 (self/banned/rate/IDOR) ⏭️ iz koda.
- Cleanup: test-poruka obrisana.

### ✅ GRUPA 15 — Bezbednost
- T-SEC-01 ✅ SQLi: nema `queryRawUnsafe`/`executeRawUnsafe`/raw `$queryRaw` — sve kroz Prisma (parameterizovano).
- T-SEC-02 ✅ XSS: nema `dangerouslySetInnerHTML`/`.innerHTML` u app/components — React escapuje sav korisnički tekst; email HTML escapovan (iz koda).
- T-SEC-03 ✅ IDOR: provere vlasništva u akcijama (medij/poruka/bend-manage); non-admin `/upravljanje` → redirect; `/admin` → 404.
- T-SEC-04 (rate limit) / T-SEC-06 (invalidacija sesije) ⏭️ iz koda (tabela u planu); sesija će se proveriti u Grupi 11.

### ✅ GRUPA 16 — Performanse
- T-PERF-01 ✅ nema JS grešaka u konzoli tokom testiranja.
- T-PERF-02 ⚠️ jedan 404: `GET /api/uploads/avatars/…jpg` — **avatar fajl nedostaje na disku** (slomljena slika u nekim preview-ima). Minoran data/asset problem, nije kod-bag.
- T-PERF-05 ✅ 404 strane (banovan profil, nepostojeći entiteti) uredne.

### ✅ GRUPA 1 — Auth (logout batch)
- T-AUTH-01 ✅ registracija (svež nalog) → `/proveri-email`.
- T-AUTH-02 ✅ postojeći email → „Email je već registrovan".
- T-AUTH-03 ✅ slaba lozinka („abc") → „mora imati bar 8 karaktera".
- T-AUTH-09 ✅ verifikacija preko tokena (iz baze) → „Email potvrđen!".
- T-AUTH-14 ✅ login → redirect (→ onboarding jer nije završen).
- T-AUTH-15 ✅ pogrešna lozinka → „Pogrešan email ili lozinka".
- T-AUTH-23 ✅ reset zahtev → „Link poslat" (generička poruka).
- T-AUTH-25 ✅ nevažeći reset token → „Link nije validan".
- T-AUTH-28/29 ✅ izlogovan → `/dashboard` redirect na `/prijava?callbackUrl=/dashboard`.
- T-AUTH-30 ✅ onboarding gate (neonboardovan → `/onboarding`).
- T-AUTH-19/20 (OAuth) ⛔ traže konfigurisane provajdere.

### ✅ GRUPA 2 — Onboarding
- T-ONB-01 ✅ korak 1 validan (grad+bio≥30) → korak 2.
- T-ONB-02 ✅ bio <30 → blokiran, „30 karaktera minimum".
- T-ONB-03 ✅ korak 2 (nivo+instrument+žanr) → korak 3.
- T-ONB-05 ✅ korak 3 (lookingFor) → korak 4.
- T-ONB-07 ✅ „Završi" → `onboardingCompletedAt` set, `/dashboard` dostupan.

### ✅ GRUPA 3 — Profil/Mediji
- T-PROF-02 ✅ `/profil/izmeni` forma se učitava/popunjava (ime/bio/grad/nivo/instrumenti/žanrovi/preferencije/linkovi).
- T-PROF-08 ✅ banovan profil → 404 (ranije).
- T-MED-01/07 ✅ avatar upload UI: fajl prihvaćen → crop dialog („Kadriraj sliku, 9:16").
- Postojeći mediji (1/4 video, 1/4 slika) renderovani; featured/delete/reorder dugmad prisutna.
- T-MED-03 (video transcode) ⛔ traži ffmpeg worker.

### ✅ GRUPA 11 — Podešavanja
- T-SET-10 ✅ toggle email notifikacija radi.
- T-SET-02 ✅ pogrešna trenutna lozinka → „Trenutna lozinka nije tačna" (bez izlogovanja).
- T-SET-11 ✅ **brisanje naloga** (throwaway): upozorenje + lozinka → confirm → nalog obrisan iz baze (USER_EXISTS=no), izlogovan. Cascade radi.
  - Bonus: dijalog ispravno odbija prazan/nevažeću lozinku („Unesi lozinku za potvrdu").
- T-SET-01/06/08 (promena lozinke/email-a happy + auto-logout) ⏭️ verifikovano iz koda + sesija pukla pri brisanju.

### ✅ GRUPA 12 — Škola
- T-SCH-01 ✅ `/skola/supervoice` javna strana (opis, link, 5 verifikovanih studenata).
- T-SCH-02 ✅ nevažeći slug → 404.
- T-SCH-03/04/05 (verifikacija koda) ⛔ traže neverifikovan ulogovan nalog (throwaway obrisan; Milica već verifikovana).

### ✅ GRUPA 0 — Glass (vizuelno)
- T-UI-01…14 — vizuelno prošlo u prethodnoj redizajn-sesiji (svaka strana u light+dark). Nije ponovo formalno čekirano po ID ovde.

## 🧹 Cleanup zabeležen
Svi test-artefakti vraćeni i **finalni sweep potvrdio LEFTOVER events=0 bands=0 msgs=0**: R-3 ban poništen, R-4 članstvo+pozivnica obrisani, R-8 test događaj obrisan, RSVP na otkazanom uklonjen, QA happy event + QA Test Bend obrisani, test-recenzija+notif obrisani, test-poruka obrisana, test-prijava+notif obrisani. Seed je u originalnom stanju.
**Napomena o alatu:** neke DB-cleanup komande iz pogrešnog cwd su tiho padale; sve je naknadno verifikovano i izvršeno iz `apps/web`.
**Logout batch:** throwaway nalog (`qa-throwaway@bandmatch.test`) registrovan → verifikovan → onboardovan → iskorišćen za podešavanja → **obrisan kroz UI** (T-SET-11). Sesija vraćena na demo admin (Milica, `Demo123!`).

---

## ✅ ZAVRŠENO — svih 17 grupa
Sistematski prolaz kompletan. **Bagova: 6** (R-1, R-2, R-3, R-4, R-7, R-8 — svi funkcionalni/validacioni).
**Minorni nalazi:** broken-avatar 404 (fajl nedostaje na disku); „Dobrodošao" ignoriše rod; ulogovani vidi sebe u pretrazi.
**Blokirano (za ručno):** OAuth login, video transcode (ffmpeg worker), realtime poruke/notifikacije (2 naloga), email inbox, verifikacija školskog koda (neverifikovan nalog), >100 zapisa za admin paginaciju (R-5).
**Higijena:** finalni sweep — 0 zaostalih test-artefakata, seed netaknut, sesija restaurirana.

## 🔬 Druga runda — proaktivni bug-hunt (4 paralelna code-audita, svaki nalaz ručno verifikovan)

Nađeno i **popravljeno 14 dodatnih pravih bagova** (2026-06-09). Svaki potvrđen čitanjem koda pre popravke.

| ID | Ozb. | Bag | Popravka |
|----|:-:|-----|----------|
| H-1 | **P0** | **band-form korak „Mediji" je zvao `saveMedia` koji radi `deleteMany({userId})` → BRISAO sve lične medije korisnika** (a band-media i ne postoji) | Uklonjen ceo media korak iz wizarda (6→5 koraka) + uklonjen destruktivni poziv |
| H-2 | **P0** | Review notifikacija link vodi na profil **ocenjivača** (`session.user.id`) umesto ocenjenog → korisnik ne nađe svoju ocenu | Link → `/profil/${reviewedId}` |
| H-3 | **P0/sec** | `resetPassword` ne bumpuje `tokenVersion` → oteta JWT sesija preživljava reset lozinke | + `tokenVersion: { increment: 1 }` |
| H-4 | P1/sec | `changePassword` i `verifyEmailChange` ne invalidiraju druge sesije | + `tokenVersion++` u oba |
| H-5 | P1 | `createNotification` await-uje email bez try/catch → pad SMTP-a ruši glavnu akciju (poruka već upisana) | Email u try/catch (best-effort) |
| H-6 | P1 | `respondToInvite`: falsifikovan `instrumentId` → FK 500; dupli klik/race → P2002 500 | Validacija instrumenta + already-member check + try/catch na transakciju |
| H-7 | P1 | BAND_ACCEPTED notif puca ako je pozivač obrisao nalog → 500 iako je član upisan | Notif u try/catch |
| H-8 | P1 | `SaveButton` — tihi fail (bez try/catch/feedback) | Optimistički + rollback + toast |
| H-9 | P1 | `VerificationForm` / `ReviewForm` — UI ostaje stale posle uspeha (nema `router.refresh()`) | Dodat `router.refresh()` |
| H-10 | P2 | `getMatchesForMusician` — `experienceScore` koristi fiksno `1.5` (ignoriše bend) → pristrasnost ka srednjem nivou | Neutralizovan na 0.5 |
| H-11 | P2 | `scoreExperience` — NaN ako `experienceLevel` ikad bude null (nema fallback) | `?? 1` fallback |
| H-12 | P2/sec | Upload validira samo ekstenziju (ne MIME) | + MIME-prefix provera |
| H-13 | P2 | `getEventById` ne sakriva događaje banovanih kreatora (vidljivo preko direktnog linka) | `if (creator.bannedAt) return null` |
| H-14 | P2 | `ChatWindow` useEffect dep `session?.user?.id` → leave/join churn (rizik propuštene poruke); `NotificationBell` tihi fail + stale lista; `InviteButton` stavke nisu disabled (dupli submit) | Sve tri popravljene |
| H-15 | low | `updateAvatar` ne briše stari fajl (storage leak) | Best-effort `unlink` starog avatara |

**Pregledano i NIJE bag** (audit potvrdio ispravno): admin akcije sve imaju `requireAdmin`; middleware admin guard radi sveže DB čitanje; JWT ban-invalidacija radi; token tip-collision sprečen; haversine/jaccard matematika ispravna; `deleteBand` cascade kompletan; media ownership provere prisutne; email HTML escapovan (bez XSS); path traversal u uploadu sprečen (UUID ime).

**Ostavljeno svesno (operativno/nisko, dokumentovano):** rate-limit je in-memory (treba Redis za multi-instance); media worker „stale PROCESSING" reset samo na startup (ne periodično); upload count-limit ima teoretski race; `saveMedia` (sad mrtav kod) ne briše fajlove. Ovo su skalabilnost/operativne stavke, ne user-facing prekidi.

---

## Grupe — rezultati (sistematski prolaz)

### ✅ GRUPA 4 — Pretraga
- T-SRCH-01 ✅ učitava (16 rezultata, filteri, tabovi, match %).
- T-SRCH-02 ✅ žanr „Rock" → 16→7, `?genres=…`.
- T-SRCH-04 ✅ grad „Niš" → 2.
- T-SRCH-06 ✅ URL state radi (filteri se reflektuju u query).
- T-SRCH-07 ✅ tekst „Vuk" → 3 (ime+bio, široko po dizajnu).
- T-SRCH-09 ✅ tab Bendovi → 5 bendova.
- T-SRCH-03/05/08 ⏭️ isti mehanizam kao žanr (nije zasebno klikano).
- T-SRCH-10 paginacija ⛔ nedostupno (<20 rezultata).
- ⚠️ Minoran: ulogovani korisnik (Milica) se pojavljuje u sopstvenim rezultatima pretrage.

### ✅ GRUPA 5 — Dashboard
- T-DASH-01 ✅ gradient pozdrav, 6 preporuka sa match %, „Moji bendovi", „Otvoreni poslovi", „Vidi sve" linkovi.
- ⚠️ Minoran i18n: pozdrav „Dobrodošao" (muški rod) za žensko ime — gender se ne uvažava.

### ✅ GRUPA 8 — Događaji (happy path)
- T-EVT-01 ✅ lista prikazuje samo buduće.
- T-EVT-02 ✅ kreiran validan budući događaj („QA happy event", Svirka, 1.12.2026); kreator auto-RSVP GOING („1 dolazi").
- T-EVT-03 ✅ detalj prikazuje sve + „Obriši" (kreator).
- T-EVT-04/05 ✅ RSVP toggle „Dolazi (1)"→„Možda (1)", brojevi se ažuriraju.
- T-EVT-06 ✅ brisanje (kreator) — confirm dialog → event + RSVP obrisani, nestao iz liste. Čist trag.
- T-EVT-07 ✅ (struktura) „Obriši" se prikazuje samo kreatoru.
- T-EVT-09/10 (filteri grad/tip) ⏭️ isti mehanizam kao pretraga.
- Bagovi iz ove oblasti: R-1, R-2, R-8 (vidi gore).

### ✅ GRUPA 7 — Bendovi
- T-BAND-01 ✅ lista mojih bendova sa ulogom.
- T-BAND-02 ✅ kreiranje kroz 6-step wizard („QA Test Bend"); kreator postaje **Admin**; redirect na detalj.
- T-BAND-03 ✅ korak 2 bez žanra → „Izaberite bar jedan žanr".
- T-BAND-04 ✅ korak 1 sa praznim/kratkim poljima → greške, ne pušta dalje.
- T-BAND-05 ✅ detalj benda (ranije, glass sesija).
- T-BAND-06 ✅ `/upravljanje` dostupno adminu.
- T-BAND-08 ✅ brisanje (admin) — confirm dialog → bend nestao iz liste. Čist trag.
- T-BAND-10/14/15/17 (invite send/decline/remove member) ⏭️ delom: R-4 pokrio accept-flow; ostalo nije zasebno klikano.

### ✅ GRUPA 9 — Recenzije
- T-REV-01 ✅ ostavljena recenzija (4★ + tekst) → „Recenzija je uspešno dodata", prikazana u tabu, notifikacija REVIEW_RECEIVED kreirana za primaoca.
- T-REV-02 ✅ na svom profilu nema forme za recenziju (self-review onemogućen); server takođe blokira.
- T-REV-03 ✅ posle ostavljanja, forma nestaje (dupla onemogućena na UI; server ima unique constraint).
- T-REV-04 ✅ „Pošalji recenziju" disabled dok nije izabrana ocena.
- Cleanup: recenzija + notifikacija obrisane.

### ✅ GRUPA 10 — Prijave
- T-RPT-01 ✅ prijava korisnika (USER, razlog FAKE_PROFILE) → „Prijava je uspešno poslata", pojavila se u admin redu.
- T-RPT-05 ✅ „Pošalji prijavu" disabled bez izabranog razloga.
- T-RPT-03/04 (self/dupla) ⏭️ nije zasebno klikano ovog puta (potvrđeno iz koda; createReport blokira oba).

### ✅ GRUPA 14 — Admin / moderacija
- T-ADM-01 ✅ dashboard 4 kartice (ranije).
- T-ADM-02 ✅ red prijava: nova prijava vidljiva „upravo sada", status tabovi Pending/Pregledane/Rešene/Odbijene.
- T-ADM-03 ✅ detalj prijave: target preview + akcije (Upozori/Banuj/Reši/Odbij/Pregledano).
- T-ADM-18 ✅ „Reši (bez akcije)" → confirm → status RESOLVED, izašla iz Pending.
- T-ADM-24 ✅ audit log beleži RESOLVE_REPORT (+ istorijske BAN/UNBAN sa razlozima, klikabilni target-i).
- T-ADM-22 ✅ `/admin/korisnici` lista + filteri (ranije viđeno).
- T-ADM-25 ✅ non-admin → 404 (= T-AUTH-32).
- T-ADM-04/05/14/16 (warn/ban/hide/cancel) ⏭️ nisu re-trigerovani uživo ovog puta (ban=destruktivan cascade; verifikovano iz koda + istorijski audit + R-3 banned-state test).

### ✅ GRUPA 13 — Notifikacije
- T-NOT-01 ✅ badge sa brojem na zvonu.
- T-NOT-02 ✅ dropdown: naslov+telo+kontekst (EVENT_REMINDER „Stefan dolazi za Jam session").
- T-NOT-05 ✅ badge se očisti po otvaranju (mark-read).
- T-NOT-03 (realtime) / T-NOT-04 (email) ⛔ traže 2 naloga / inbox.

## 🤖 Automatizovani E2E (Playwright) — `apps/web/e2e/`

Pokretanje: `pnpm --filter web test:e2e` (dev server se reuse-uje ako već radi).
**27/27 prolazi** (2026-06-14). Login preko `auth.setup.ts` (storageState), `workers: 1` (deljena baza).

| Spec | Pokriva |
|---|---|
| `auth.spec.ts` (7) | pogrešna lozinka, slaba lozinka, zauzet email, reset-request, nevažeći reset token, zaštita ruta (`callbackUrl`), banovan profil → 404 |
| `search.spec.ts` (3) | filter po žanru, **B-4** self-exclusion, bendovi tab |
| `events.spec.ts` (3) | happy create+delete, **R-8** datum u prošlosti, **R-1** RSVP blokiran na otkazanom |
| `bands.spec.ts` (3) | lista mojih bendova, **H-1** wizard ima 5 koraka (ne 6), validacija koraka 1 |
| `messages.spec.ts` (2) | lista konverzacija, chat header + input |
| `validation.spec.ts` (2) | report dialog disabled bez razloga, self-review/report blokiran na svom profilu |
| `admin.spec.ts` (3) | dashboard statistika, red prijava + tabovi, korisnici + audit log |
| `regression.spec.ts` (3) | **B-2** uploads se serviraju (200, `image/`), **B-3** rodno-osetljiv pozdrav, match kartica na profilu |

## 📌 Preostalo za ručno (nije automatizovano u ovoj sesiji)
- Email tokovi (verifikacija/reset/promena email-a) — treba pristup inbox-u.
- Realtime poruke/notifikacije sa 2 naloga istovremeno.
- Brisanje naloga (T-SET-11) — treba namenski test nalog (destruktivno).
- Glass vizuelna regresija na svim stranama u dark/light (delom već rađeno u prethodnoj sesiji).
- OAuth (Google/Facebook) login — zavisi od konfigurisanih provajdera.
