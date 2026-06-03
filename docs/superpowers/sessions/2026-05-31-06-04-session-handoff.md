# Session Handoff — 31. maj – 4. jun 2026

**Prethodni handoff:** [`2026-04-14-24-session-handoff.md`](./2026-04-14-24-session-handoff.md)

**Fokus:** Landing redesign — pravi AI asseti (portreti + hero video), prerada svih sekcija, finale, i kompletan responsive pass (desktop / 2K / 4K / tablet / telefon).

**Spec:** [`2026-05-26-landing-redesign-design.md`](../specs/2026-05-26-landing-redesign-design.md) · [`2026-05-26-landing-redesign-assets.md`](../specs/2026-05-26-landing-redesign-assets.md)
**Plan:** [`2026-05-26-landing-redesign.md`](../plans/2026-05-26-landing-redesign.md)

**Repo HEAD:** `7444143` · **Ukupno commit-ova:** 306 · **`origin/main`:** push-ovano (do `7444143`).

> Napomena o git nalogu: repo je vlasništvo gh naloga **`Beeutifull`** (privatan). Lokalno su ulogovana dva gh naloga; za push mora biti aktivan `Beeutifull` (`gh auth switch --user Beeutifull`), pa `git -c credential.helper='!gh auth git-credential' push`. Commit-ovi se autoruju kao `nemanjasportingrock` (lokalni git user) — to je očekivano.

---

## Šta je urađeno ove sesije (commit-ovi `2a1bca6` → `7444143`)

### 1. Pravi asseti (`2a1bca6`)
- **8 portreta muzičara** generisanih u Midjourney-ju (phone-shot, autentičan „nije AI" stil, balkanske crte): **4 video loop-a** (`01` Ana, `04` Nikola, `05` Mila, `08` Tara) + **4 slike** (`02` Marko, `03` Lena, `06` Jovana, `07` Stefan). Fajlovi u `apps/web/public/landing/portraits/`.
- Video-i kompresovani `ffmpeg`-om na ~0.7 MB (544×720, bez audija); slike → `cwebp` ~40–65 KB (720px). Za video portrete izvučeni i poster `.webp`.
- Hero video (`hero-loop.mp4`, ~3.7 MB) je **originalni** instrument-snimak — pokušaj zamene multi-cut montažom je odbačen (delovalo sterilno), ostavljen original.
- `lib/landing/data.ts`: dodat `getPortraitMedia()` (vraća `{image, video}` po id-u; grid bira video → slika → gradijent).

### 2. Prerada sekcija (`2a1bca6`)
- **Hero:** `AnimatedGradientBg` (drifting orbs), **`isolate` fix** za z-index videa (negativni z-index je „bežao" iza neprozirne pozadine stranice), full-height, video bg.
- **Stats:** izbačeni mali brojevi (16/5/5 su štetili — deluje prazno) → **„scene" marquee** žanrova/instrumenata/gradova (raznovrsnost umesto količine).
- **MatchShowcase:** reframe sa „algoritma" na **ljude** — pravi lice + „Traži…" status pill + matched tagovi umesto hladnog `%`; `GridBackground` (suptilni grid sa radial maskom).
- **HowItWorks:** gradijentni borderi + tonisane kartice, animirani mockupovi (typewriter email, ekvilajzer, match barovi sa **pravim licima** + count-up), akcentni glow iza kartica, brojevi u brand gradientu.
- **MusiciansGrid:** 8 osoba (5Ž/3M), gradijentni borderi, video/slika/gradijent fallback.
- **FinalCta** (`2a1bca6` + `88a6df9`): **zid pravih lica** zatamnjen iza CTA, glitch (RGB-split) na „zasviraš", bogat footer (full-bleed borderi), izbačen „Napravljeno u Srbiji".
- Nove komponente: `AnimatedGradientBg`, `GridBackground`.

### 3. Responsive — veliki ekrani (`606c02d`)
- `2xl` tier (≥1536) — uvećani naslovi/kontejneri/kartice.
- **Landing-scoped root font-size scaling** za 2K/4K preko `html:has(.bm-landing)` (1920→17px, 2560→19.5px, 3840→25px) — skalira sve rem-bazirano proporcionalno, **bez uticaja na ostatak app-a**.

### 4. Responsive — mobilni (`0f9d32b`, `5771768`, `7444143`)
- `VideoBackground`: skinut „desktop-only" gejt → **hero video se pušta i `object-cover` lepo odseca na telefonu** (i dalje poštuje reduced-motion).
- Hero h1 veći/upakovaniji na mobilnom; CTA dugmad **iste širine** (full-width) na telefonu, auto od `sm`.
- **MatchShowcase** (mobilni): status pill + tagovi u **desnom stubu** pored avatara/imena (popunjava praznu desnu stranu); desktop ostaje stakovan.
- **HowItWorks** (mobilni): veliki broj **levo** + naslov/opis desno (broj skaliran da prati visinu teksta); desktop ostaje broj-gore.
- MatchShowcase full-height + centriranje **samo na `md+`** (telefon je dobijao ogroman prazan razmak); stegnut mobilni padding.

---

## Stanje / sledeći koraci
- **Mobilni audit:** Hero, Stats, MatchShowcase, HowItWorks, UseCases, FinalCta — prošli i izgledaju dobro. Grid muzičara, UseCases i finale se nisu dodatno dorađivali na telefonu (deluju ok, ali nije bilo finog prolaska kao kroz Match/HowItWorks).
- **Asseti za dopunu (opciono):** Marko (`02`) je B&W među šarenima; ostala 4 video portreta mogu kasnije; CTA `cta-loop` slot više se ne koristi (finale je zid lica).
- **Tablet (768) sitnica:** 3-kolonski gridovi (UseCases/HowItWorks/MatchShowcase) su malkice tesni tačno na 768 — može prelazak na više kolona tek od `lg` ako se želi prozračnije.
- Stats brojevi: vratiti pravi brojčani prikaz kada baza pređe stotine (može data-driven, prikaži tek iznad praga).
