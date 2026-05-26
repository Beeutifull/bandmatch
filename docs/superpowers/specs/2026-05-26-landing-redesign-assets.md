# Landing Redesign — Asset Generation Spec

Companion to `2026-05-26-landing-redesign-design.md`. Generate these in Midjourney while the implementation plan executes. Final files go to `apps/web/public/landing/`.

---

## Style anchor

All portraits share this style so the grid reads as one cohesive scene rather than 12 separate stock photos:

> CineStill 800T tungsten film aesthetic, candid editorial portrait, dimly lit interior with neon magenta and lime green accent lighting, soft atmospheric haze, characteristic film halation around light sources, 50mm portrait lens, shallow depth of field f/1.4, Eastern European indie music scene aesthetic

Apply this string at the end of every portrait prompt (before the parameters block).

**Parameters for all 12 portraits:** `--ar 3:4 --style raw --stylize 200 --v 7`

---

## Portrait prompts (12 total)

Each prompt ends with the style anchor above. Filenames follow zero-padded numbering — final file goes to `apps/web/public/landing/portraits/01.webp` (or `.jpg`), and so on.

### 01 — Ana P. · Vokal · Pop, R&B · Beograd

> Documentary portrait of a 22-year-old young woman with mid-length dark hair and small silver hoop earrings, vintage cropped band t-shirt and high-waisted jeans, holding a vintage cardioid microphone with both hands close to her mouth, eyes closed mid-phrase, dimly lit basement rehearsal room, vintage Yugoslav band poster blurred on wall behind her. [STYLE ANCHOR]

### 02 — Marko D. · Gitara · Rock / Alternative · Beograd

> Documentary portrait of a 24-year-old man with messy short hair and a few days of stubble, oversized vintage flannel shirt unbuttoned over a band t-shirt, looking down at the neck of a sunburst Telecaster electric guitar with focused concentration, hands mid-chord, warm tungsten lamp on a small amp behind him. [STYLE ANCHOR]

### 03 — Mila K. · Bubnjevi · Rock / Punk · Novi Sad

> Documentary portrait of a 23-year-old young woman with shoulder-length dark hair pulled back and side bangs, oversized vintage Sonic Youth-style t-shirt and ripped jeans, mid-laugh after a take, drumsticks in one hand resting on a snare drum, drum kit cymbals catching neon light, post-rehearsal candid moment. [STYLE ANCHOR]

### 04 — Dušan L. · Bas · Funk / Jazz · Beograd

> Documentary portrait of a 21-year-old man with closely-cropped dark hair and round wire-frame glasses, slim black turtleneck, holding a Fender Precision bass low on his hip, half-smiling with his eyes off-camera looking at someone laughing, brass section blurred in deep background of a small jazz club. [STYLE ANCHOR]

### 05 — Lena S. · Klavijature · Synth / Electronic · Beograd

> Documentary portrait of a 25-year-old young woman with platinum blonde pixie cut and dark eyeliner, oversized vintage technical jacket over a graphic tee, hands hovering over a vintage Roland Juno synthesizer, magenta and cyan synth display glow reflecting on her face, dark home studio at night. [STYLE ANCHOR]

### 06 — Nikola V. · Saxofon · Jazz · Novi Sad

> Documentary portrait of a 26-year-old man with shoulder-length curly dark hair tied back and a small beard, dark unbuttoned blazer over a plain shirt, alto saxophone held vertically with one hand on the neck, looking thoughtfully off to the side, smoke-filled small club lit by a single spotlight from the side. [STYLE ANCHOR]

### 07 — Tara M. · Violina · Indie / Crossover · Beograd

> Documentary portrait of a 24-year-old young woman with long auburn hair tied loosely back, light knit sweater and small earrings, violin tucked under her chin with bow mid-air, eyes focused on sheet music off-camera, rehearsal space with string-light strung along a brick wall, soft warm-and-cool lighting mix. [STYLE ANCHOR]

### 08 — Stefan J. · Beats / DJ · Hip-hop · Beograd

> Documentary portrait of a 23-year-old man with short fade haircut and a thin gold chain, oversized graphic hoodie pushed up at the sleeves, leaning over an MPC sampler and laptop on a small desk, hand tapping a pad, screen glow lighting his face, dorm-room-style studio with vinyl records lined behind him. [STYLE ANCHOR]

### 09 — Jovana R. · Akustična gitara · Folk / Singer-songwriter · Subotica

> Documentary portrait of a 22-year-old young woman with long wavy brown hair and a small nose stud, vintage cream-colored sweater and patterned scarf around her neck, sitting cross-legged on a wooden floor holding a small parlor acoustic guitar, looking down at the strings, soft afternoon window light from one side, warm earth-tone room. [STYLE ANCHOR]

### 10 — Filip A. · Vokal · Hip-hop / Rap · Beograd

> Documentary portrait of a 27-year-old man with short twists and a dark beard, oversized sports jersey and chain, holding a SM58 microphone close, mouth mid-bar, intense focused expression directly at camera, dark studio with neon magenta panel light behind him, condenser pop-filter blurred in foreground. [STYLE ANCHOR]

### 11 — Mina C. · Violončelo · Indie / Classical · Beograd

> Documentary portrait of a 26-year-old young woman with chin-length dark bob and red lipstick, vintage black velvet top, cello between her knees with bow drawn across the strings, eyes closed in concentration, intimate small living-room rehearsal with a vintage Persian rug visible behind her, warm tungsten lamp lighting. [STYLE ANCHOR]

### 12 — Petar B. · Producent / laptop · Electronic · Niš

> Documentary portrait of a 25-year-old man with longish dark hair tied in a small bun and small beard, plain black t-shirt, hands hovering over a laptop and small MIDI keyboard on a desk, single studio monitor speaker glowing on each side, dimly lit room with a soft blue LED strip behind the monitor, focused on screen. [STYLE ANCHOR]

---

## Video loop prompts (2 total)

Workflow: generate the key frame in Midjourney first (using the prompts below), then feed the still into Runway Gen-4, Kling AI, or Pika 2.1 with the motion prompt to animate.

### Loop 1 — Hero background

**MJ key frame:**

> Cinematic close-up of two hands strumming an electric guitar in a dimly lit Belgrade rehearsal room, neon magenta and lime green light spilling across the strings and the fretboard, atmospheric haze in the air, no face visible, shallow depth of field f/1.4, Kodak Vision3 500T film aesthetic with natural film halation. --ar 16:9 --style raw --stylize 200 --v 7

**Image-to-video prompt (Runway / Kling / Pika):**

> Subtle camera drift to the right, hands continue strumming in slow motion, faint atmospheric haze drifts upward, gentle neon light flicker, seamless loop, no scene change, no people walking into frame, 6 seconds.

**Output specs:** 1920×1080, H.264, ≤ 2 MB, name `hero-loop.mp4`. Also export a single still frame as `hero-poster.jpg` (same resolution).

### Loop 2 — Final CTA background

**MJ key frame:**

> Wide cinematic shot of a young indie band silhouette on a small basement stage backlit by neon purple and lime stage wash, audience hands raised in soft-focus foreground, atmospheric haze, no individual faces recognizable, Kodak Vision3 500T film aesthetic with natural halation around stage lights. --ar 16:9 --style raw --stylize 200 --v 7

**Image-to-video prompt:**

> Slow drift camera moving forward through the audience hands toward the stage, band silhouettes sway gently, neon stage lights pulse softly, no cuts, seamless loop, 6 seconds.

**Output specs:** 1920×1080, H.264, ≤ 2 MB, name `cta-loop.mp4`. Export a still frame as `cta-poster.jpg`.

---

## Drop-in instructions

When you have the assets:

```bash
# from repo root
cp ~/Downloads/01.webp apps/web/public/landing/portraits/01.webp
cp ~/Downloads/02.webp apps/web/public/landing/portraits/02.webp
# ...repeat for 12
cp ~/Downloads/hero-loop.mp4 apps/web/public/landing/hero-loop.mp4
cp ~/Downloads/hero-poster.jpg apps/web/public/landing/hero-poster.jpg
cp ~/Downloads/cta-loop.mp4 apps/web/public/landing/cta-loop.mp4
cp ~/Downloads/cta-poster.jpg apps/web/public/landing/cta-poster.jpg

git add apps/web/public/landing/
git commit -m "landing: drop in Midjourney assets"
git push
```

The deployed site picks them up automatically — `PortraitPlaceholder` server-side `existsSync` check swaps gradient → `next/image`, and `VideoBackground` client-side `HEAD` fetch swaps gradient → `<video>`. No code change required.
