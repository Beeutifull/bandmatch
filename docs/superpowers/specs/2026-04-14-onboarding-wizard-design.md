# Onboarding Wizard — Design

**Datum:** 2026-04-14
**Status:** Draft (čeka user review)

## Context

Trenutno posle registracije i verifikacije email-a korisnik sleti na `/dashboard` sa "Napravi profil" banerom koji se može ignorisati. Nema vođenog toka za popunjavanje osnovnih podataka, pa korisnici mogu provesti vreme u praznom dashboard-u bez profila i samim tim ne ulaze u pretragu/match flow. Cilj je uvesti **obavezan, jednokratan wizard** koji pokriva tri obavezna koraka i jedan opcioni, sa validacijom po koraku i parcijalnim čuvanjem. Posle završetka, profil se menja isključivo na postojećoj `/profil/izmeni` stranici.

## Ciljevi

- Novi korisnik mora da popuni grad, kratak bio, nivo iskustva, bar jedan instrument, bar jedan žanr i šta traži pre nego što dobije pristup ostatku aplikacije
- Mediji i linkovi ostaju opcioni (mogu se preskočiti, popuniti kasnije na `/profil/izmeni`)
- Wizard je jednokratan — kad se završi, `onboardingCompletedAt` se postavlja i `/onboarding` postaje nedostupno
- Parcijalno čuvanje: refresh/logout tokom wizarda ne gubi unete podatke

## Non-Goals

- Re-onboarding flow (nema "Pokreni onboarding ponovo" dugmeta)
- Prikaz progresa profila na dashboardu posle završetka ("40% profil kompletiran" karta)
- A/B varijante copy teksta
- Gamifikacija/bedževi za popunjavanje

## Struktura koraka

| # | Naslov | Obavezno | Opciono |
|---|---|---|---|
| 1 | O tebi | grad, bio (min 30 karaktera) | avatar |
| 2 | Muzika | nivo iskustva, ≥1 instrument, ≥1 žanr | — |
| 3 | Saradnja | ≥1 stavka "tražim" | dostupnost, oprema |
| 4 | Mediji i linkovi | — (sve opciono) | video/slika, Instagram, YouTube, website, telefon |

Ime korisnika se ne unosi u wizardu — dolazi iz `User.name` postavljenog tokom registracije, prikazano read-only u koraku 1.

## Rute i enforcement

### Rute

- `/onboarding` — jedna ruta, server component čita `musicianProfile`, predaje klijentu početni korak (prvi neispunjen)
- "Napred / Nazad" su lokalni klijent-side prelazi (bez navigacije)
- `/profil/izmeni` — postojeća forma, ostaje za kasnije izmene (bez step-a, bez progress bar-a)

### Middleware enforcement

U `middleware.ts`, posle postojeće auth provere:

- Ulogovan **i** `musicianProfile == null` ili `musicianProfile.onboardingCompletedAt == null` → sve rute osim:
  - postojećih javnih/auth ruta
  - `/onboarding`
  - `/api/*`
  - `/_next`, statički asseti
  
  → redirect na `/onboarding`

- Ulogovan i završio onboarding i poseti `/onboarding` → redirect na `/dashboard`

### Login redirect

`app/(auth)/prijava/page.tsx` hardcoded redirect na `/dashboard` ostaje — middleware će dalje preusmeriti na `/onboarding` ako treba. Ne dupliramo logiku.

## UX

### Progress indicator (sticky top)

- 4 tačke sa brojem i labelom: `1 O tebi · 2 Muzika · 3 Saradnja · 4 Mediji`
- Aktivan: tamnija boja + veći prsten
- Završeni: check ikonica
- Neaktivni: siva
- Ispod: tanka progress linija (25/50/75/100%)

### Validacija

- Klik "Napred" pokreće Zod šemu samo za trenutni korak (3 per-step šeme + 1 total šema za korak 4)
- Fail → crveni toast gore (npr. "Popuni: grad, bio") + inline crvene poruke ispod polja
- Dugme "Napred" je uvek klikabilno — pristupačnije i ne skriva razlog zaustavljanja
- Korak 4 ima dva dugmeta: "Završi" (snima popunjeno) i "Preskoči sve" (oba kompletiraju onboarding)

### Parcijalno čuvanje

- Svaki uspešan "Napred" zove `saveOnboardingStep(step, data)` koji radi `upsert` **samo** polja tog koraka
- Refresh: server component pročita profil, klijent nastavi od prvog nepopunjenog koraka
- "Završi" ili "Preskoči sve" na koraku 4 zove `completeOnboarding()` → postavlja `onboardingCompletedAt = now()` → redirect na `/dashboard`

### Izračunavanje početnog koraka

Server-side logika pri učitavanju `/onboarding`:

1. Ako `profile == null` ili (nema `city` ili `bio` kraći od 30) → korak 1
2. Inače ako nema `experienceLevel`, ili `instruments.length == 0`, ili `genres.length == 0` → korak 2
3. Inače ako `lookingFor.length == 0` → korak 3
4. Inače → korak 4

## Baza

### Migracija

Dodati u `MusicianProfile`:

```prisma
onboardingCompletedAt DateTime? @map("onboarding_completed_at")
```

Prisma migracija naziva `onboarding_completed_at`.

### Grandfather postojećih profila

Prilikom deploy-a na produkciju, jednokratna SQL komanda nakon migracije:

```sql
UPDATE musician_profile
SET onboarding_completed_at = created_at
WHERE city IS NOT NULL AND bio IS NOT NULL;
```

Razlog: već popunjeni profili ne smeju da upadnu u wizard retroaktivno.

U dev-u trenutno nema profila (baza resetovana tokom QA), pa grandfather nije potreban lokalno.

## Komponente

### Novi fajlovi

- `app/(app)/onboarding/page.tsx` — server component, učitava profil, renderuje `<Wizard initialStep={...} initialData={...} />`
- `components/onboarding/wizard.tsx` — client, drži step state, progres header, "Napred/Nazad" logika
- `components/onboarding/steps/step-about.tsx` — korak 1
- `components/onboarding/steps/step-music.tsx` — korak 2
- `components/onboarding/steps/step-collab.tsx` — korak 3
- `components/onboarding/steps/step-media.tsx` — korak 4
- `actions/onboarding.ts` — `saveOnboardingStep`, `completeOnboarding`

### Reciklirane komponente iz `/profil/izmeni`

- Dropdown za grad (postoji u `musician-form.tsx`)
- Multi-select za instrumente i žanrove
- Avatar upload (isti endpoint)
- Media upload (`MediaShowcaseEditor` — ista komponenta, ponovo korišćena u koraku 4)

### Izmenjeni fajlovi

- `middleware.ts` — dodati proveru `onboardingCompletedAt`
- `prisma/schema.prisma` — novo polje
- `app/(app)/dashboard/page.tsx` — ukloniti "Napravi profil" welcome banner (mrtav kod posle ovog feature-a)

## Edge cases

- **Social login (Google/Facebook)**: isti flow — NextAuth pravi User bez MusicianProfile, middleware šalje u wizard
- **Logout tokom wizarda**: parcijalni podaci ostaju u bazi. Sledeći login nastavlja odakle je stao
- **User obriše grad na `/profil/izmeni` posle završetka wizarda**: ne vraća ga u wizard (flag je true). Validacija na `/profil/izmeni` je zasebna obaveza — minimalno, `upsertMusicianProfile` i dalje traži grad kao required
- **Gost poseti `/onboarding`**: middleware šalje na `/prijava?callbackUrl=/onboarding`

## Verifikacija

Ručni test plan (dopuna QA dokumenta `docs/qa/user-test-plan.md`):

1. **Fresh registracija → wizard**
   - Registruj se, potvrdi email, loguj se
   - Verifikacija: redirect ide na `/onboarding` sa korakom 1
   - Pokušaj da odeš na `/dashboard`, `/pretraga`, `/poruke` → svi redirektuju na `/onboarding`

2. **Validacija koraka 1**
   - Klik "Napred" bez grada i bio → toast + inline greške
   - Unesi bio od 10 karaktera → inline greška "min 30"
   - Unesi grad + bio ≥30 karaktera → prelaz na korak 2

3. **Parcijalno čuvanje**
   - Popuni korak 1, klikni "Napred", refresh stranice
   - Verifikacija: wizard otvara korak 2, podaci iz 1 su sačuvani u bazi

4. **Validacija koraka 2**
   - Bez instrumenata i žanrova → toast i inline greške
   - Doda 1 instrument + 1 žanr + nivo iskustva → prelaz na korak 3

5. **Validacija koraka 3**
   - Bez "tražim" → toast
   - Izaberi "Bend" → prelaz na korak 4

6. **Korak 4 — preskakanje**
   - Klik "Preskoči sve"
   - Verifikacija: `onboardingCompletedAt` postavljen, redirect na `/dashboard`
   - Pokušaj ponovo `/onboarding` → redirect na `/dashboard`

7. **Korak 4 — popunjeno**
   - Upload avatara i unos Instagram linka
   - Klik "Završi" → redirect na `/dashboard`, profil pokazuje avatar i link (na `/profil/[id]` nakon što se fix za prikaz kontakta implementira — van scope-a ovog spec-a)

8. **`/profil/izmeni` posle wizarda**
   - Poseti `/profil/izmeni`
   - Verifikacija: forma vidi sve sekcije, bez step-a i progress bar-a

## Ne obrađuje se u ovom spec-u

Sledeće stavke iz QA feedback-a su zasebni specovi:

- Verify email invalid page — pre-fill email
- Admin/superuser za report listu
- Video upload 500 error
- Duplikat video upload UI
- Prikaz kontakta i opreme na profilu (visibility model)
- Self-save / self-message / self-like blokovi
- Search debounce, city debounce, pagination/infinite scroll
- Saved state persistence (refresh bug)
- Emojis → lucide ikone
- Mobile bottom tab bar
- Dashboard redizajn
