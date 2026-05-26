# Landing Page Redesign — Design Spec

**Date:** 2026-05-26
**Status:** Design approved, ready for implementation plan
**Path being replaced:** `apps/web/app/page.tsx`

## Goal

Replace the current generic landing page with a production-grade page that:

1. Speaks specifically to **young musicians (18–25) entering the Serbian music scene** for the first time.
2. Shows the actual product (UI screens, match algorithm in action) rather than only describing it.
3. Uses an electric-neon underground aesthetic refined from the current hero, paired with cinematic AI-generated video loops and a curated grid of musician portraits.
4. Reads as authentically Belgrade/Novi Sad/Niš — not generic global SaaS.

## Persona & tone

**Primary persona:** 18–25, learning or recently started an instrument, looking for their first band, a jam partner, or an audition opportunity. They are confident on Instagram and TikTok, follow indie Serbian and regional bands, and have probably seen Splice, Bandcamp, and Spotify landings.

**Tone:** Encouraging, low-pressure. "Svako počinje negde." Avoid pro-tools intimidation. Use second-person singular (`ti`, `tvoj bend`) throughout the copy.

## Visual identity

| | |
|---|---|
| **Mood** | Electric Neon Underground (refined version of current hero) |
| **Primary background** | `#1a1523 → #2d1b4e → #4a1d7a` deep purple gradient |
| **Accent — lime** | `#88cb10` (electric green, primary CTA) |
| **Accent — violet** | `#c36fef` (secondary, glow effects) |
| **Accent — warm** | `#e7c021` (yellow, used sparingly for highlights) |
| **Photographic style** | Realistic, with subtle **CineStill 800T** influence — real photos that naturally exhibit neon halation, magenta highlights, and cinematic film grain. Avoid flat illustration. |
| **Typography** | Body: Inter. Display: Anton (already loaded in root layout). Monospace accents: JetBrains Mono. Black weights for hero, light for body. |

## Sections

The landing is composed of seven sections, top to bottom:

### 01 · Hero — `MUST`

**Purpose:** Hook in 5 seconds. Communicate the value proposition and route to register.

**Content:**
- Headline (e.g., "Pronađi muzičare. Napravi bend. Zasviraj.")
- Subheadline (one-liner)
- Primary CTA: "Registruj se besplatno"
- Secondary CTA: "Pretraži muzičare"
- Live stat pill: "{musicianCount + bandCount} muzičara aktivno traži saradnju"
- Right side: 3 floating match cards with portrait + role + match %

**Visuals:**
- Background: hero video loop (5–8s, 16:9, seamless, muted, autoplay)
- Background: ambient purple gradient + decorative radial orbs (already in current hero, reuse pattern)
- Match cards: glassmorphism (`backdrop-blur-xl` + `bg-white/[0.07]`)

**Motion:**
- Text: stagger fade-up on mount
- Match cards: slight parallax on cursor move, gentle float idle animation
- CTA: hover lift + glow pulse, magnetic cursor on desktop

### 02 · Live Stats — `MUST`

**Purpose:** Social proof through real numbers, no testimonials needed.

**Content:**
- Three big numbers: musicians (`musicianCount`), bands (`bandCount`), cities covered (`distinct city count` from `musicianProfile`).
- Each number has a small label below.

**Visuals:**
- Wide horizontal strip, dark background continuation, subtle audio-waveform decoration
- Numbers in display weight, accent-lime color

**Motion:**
- Numbers count-up from 0 to actual value on first viewport enter (intersection observer)

### 03 · Match Showcase — `MUST`

**Purpose:** Demonstrate the matching algorithm visually. This is the magic.

**Content:**
- Section heading: "Algoritam koji zna šta tražiš"
- Filter chip row of ~8 chips (genres, instruments, cities). The first three (e.g., `Rock`, `Beograd`, `Gitara`) activate one at a time as the user scrolls into the section; the rest stay inactive but visible.
- Three musician cards appear one after another as each chip activates, with their match % counting up from 0 to 78–94%.
- Small explainer text: "Match po žanru × instrumentu × gradu × nivou"

**Visuals:**
- Cards larger than hero cards; show portrait, name, role, city, match %, top 3 shared tags
- Filter chips: pill-style, glow on activation

**Motion:**
- Scroll-pinned (Framer Motion `useScroll`): chips activate one by one, then cards slide in stagger, then % counts up
- One full sequence plays over ~1 viewport-height of scroll

### 04 · Kako radi (3 koraka) — `MUST`

**Purpose:** Reduce friction by showing the onboarding path is short.

**Content:**
- Three steps: "Registruj se" → "Napravi profil" → "Pronađi bend"
- Each step has a small description (1 sentence) and a mini product UI mockup

**Visuals:**
- Mini-mockups are **built in code** (Tailwind components styled as if they were app screens) — no external assets needed.
- Step numbers in serif-italic display style for editorial accent.

**Motion:**
- Horizontal scroll-pinned on desktop (pin section, scroll moves through steps).
- Vertical stack on mobile.

### 05 · Real Musicians Grid — `MUST`

**Purpose:** "Ovi su pravi ljudi, ja mogu biti među njima."

**Content:**
- Grid of 12 portraits (4 × 3 on desktop, 2 × 6 on mobile)
- On hover: portrait fades to duotone (purple/lime), name + city + instrument + genre appear

**Visuals:**
- All 12 from the same Midjourney prompt template for consistency
- Subtle border-radius, slight outer glow on hover

**Motion:**
- Lazy reveal on scroll (intersection observer + stagger)
- Hover: scale 1.02 + duotone overlay + info reveal

### 06 · Use Cases (3 persona) — `OPTIONAL but kept`

**Purpose:** Confirm the platform covers all entry points.

**Content:**
- Three cards: "Tek počinješ?" / "Već sviraš?" / "Tražiš nastup?"
- Each card has an illustration accent, a one-line description, and a CTA link

**Visuals:**
- Cards use the same glassmorphism as hero cards
- Accent colors per card (lime / violet / warm)

**Motion:**
- Stagger reveal on scroll
- Hover: lift + accent border

### 07 · Final CTA + Footer — `MUST`

**Purpose:** Last push before exit.

**Content:**
- Big headline: "Spreman da zasviraš?"
- Primary CTA repeated (large): "Registruj se besplatno"
- Line under CTA: "{musicianCount + bandCount} muzičara već svira. Ti si sledeći." — exact copy may evolve in implementation, but the slot is one short reassurance line that references the live stat.
- Footer below: links (O nama, Kontakt, Privatnost, Pravila), small logo, copyright

**Visuals:**
- CTA section: dedicated video loop background (different from hero, atmospheric wide shot) — or reuse hero loop if budget tight
- Footer: solid dark, minimal

**Motion:**
- CTA button: magnetic cursor, glow pulse
- Section fade-in on scroll

## AI assets to generate

### Portraits (12 total)

| # | Persona | Instrument | Genre | City |
|---|---|---|---|---|
| 01 | F, 22 | Vokal | Pop / R&B | Beograd |
| 02 | M, 24 | Gitara | Rock / Alternative | Beograd |
| 03 | F, 23 | Bubnjevi | Rock / Punk | Novi Sad |
| 04 | M, 21 | Bas | Funk / Jazz | Beograd |
| 05 | F, 25 | Klavijature | Synth / Electronic | Beograd |
| 06 | M, 26 | Saxofon | Jazz | Novi Sad |
| 07 | F, 24 | Violina | Indie / Crossover | Beograd |
| 08 | M, 23 | Beats / DJ | Hip-hop | Beograd |
| 09 | F, 22 | Akustična gitara | Folk / Singer-songwriter | Subotica |
| 10 | M, 27 | Vokal | Hip-hop / Rap | Beograd |
| 11 | F, 26 | Violončelo | Indie / Classical | Beograd |
| 12 | M, 25 | Producent / laptop | Electronic | Niš |

**Midjourney prompt template** (will produce final 12 prompts separately):

> `Documentary portrait of a {age}-year-old {gender} {ethnicity hint: Eastern European / Balkans} musician, {instrument-specific pose and hands detail}, {wardrobe: vintage band t-shirt, leather jacket, denim, etc.}, {setting: dimly lit basement rehearsal room / underground club / rooftop at dusk / home studio}, neon magenta and lime green accent lighting, CineStill 800T film aesthetic with characteristic halation around lights, 50mm lens, shallow depth of field, candid expression, indie magazine editorial feel --ar 3:4 --style raw --stylize 200 --v 7`

The actual 12 prompts will be written out in a separate file once the spec is approved.

### Video loops (2 total)

**Loop 1 — Hero background:**

> Cinematic close-up of a guitarist's hands on the strings of an electric guitar in a dimly lit Belgrade rehearsal room, neon magenta and lime green light spilling across the strings and fingers, atmospheric haze, slow drift camera, shallow depth of field, slow motion, looped seamlessly, no people faces visible. 16:9 cinematic. 6 seconds.

**Loop 2 — Final CTA background:**

> Wide cinematic shot of a young indie band silhouette on a small basement stage with audience hands raised in foreground, slow drift camera, neon purple and lime stage wash, soft atmospheric haze, no individual faces recognizable, slow motion, seamless loop. 16:9 cinematic. 6 seconds.

**Workflow:** Midjourney generates the key frame → Runway Gen-4 / Kling AI / Pika 2.1 animates with "subtle camera drift, slow motion, atmospheric, seamless loop" prompt → export as MP4 H.264, max 2 MB each.

### Product UI mockups (3)

Built directly in code as Tailwind components. No external generation.

## Technical decisions

| | |
|---|---|
| **Page file** | `apps/web/app/page.tsx` (replace existing) |
| **Component layout** | One file per section under `apps/web/components/landing/` (`HeroSection.tsx`, `StatsSection.tsx`, `MatchShowcase.tsx`, `HowItWorks.tsx`, `MusiciansGrid.tsx`, `UseCases.tsx`, `FinalCta.tsx`). Each section is self-contained, takes its own data as props. |
| **Asset directory** | `apps/web/public/landing/` — `hero-loop.mp4`, `cta-loop.mp4`, `portraits/01.jpg ... 12.jpg` |
| **Placeholder strategy** | First implementation pass uses pure-CSS gradient placeholders in the asset slots. Once Midjourney + video outputs land, swap files in `/public/landing/` — no code change required. |
| **Animation library** | `framer-motion` (add to dependencies). Plain CSS where Framer Motion is overkill (background glow pulse, audio wave). |
| **Data fetching** | Server component for the page. Same Prisma queries as current (`musicianProfile.count`, `band.count`, plus distinct cities count). |
| **Performance budget** | Hero/CTA video ≤ 2 MB each (H.264, target 1500–2000 kbps). Portraits ≤ 80 KB each (WebP, quality 75–80). Total above-the-fold weight ≤ 3 MB. Lazy load grid portraits with `next/image`. |
| **Mobile strategy** | Mobile-first Tailwind. Below 768 px width: hero video replaced with a static poster image (saves battery + data). Horizontal-scroll sections collapse to vertical stacks. |
| **Accessibility** | Respect `prefers-reduced-motion` for all Framer Motion animations. Captions/labels for stat numbers. Sufficient color contrast on lime/violet text on dark background. |

## Out of scope (deferred)

- **School partnership block** — explicitly cut by user. School-partner page at `/za-skole` continues to exist independently.
- **Testimonials / quotes** — no copy yet, deferred until real users exist.
- **Animated cursor effects globally** — landing-page-only; not introducing site-wide cursor.
- **Internationalization** — landing is Serbian-only first; English version deferred.
- **A/B variants** — single version goes live; experimentation comes later.

## Approval checklist (for user review)

- [ ] Section list (7 sections) is correct.
- [ ] Persona and tone match what you intend.
- [ ] 12 portraits is the right count (not 8, not 15).
- [ ] 2 video loops is the right count (not 1 reused everywhere).
- [ ] CineStill 800T realistic-with-subtle-stylization style is what you want.
- [ ] Tech approach (Framer Motion, one component per section, placeholder strategy) is acceptable.
- [ ] Performance budget targets feel right.
