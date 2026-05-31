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

## Hero video loop — multi-cut (~15s total)

**New approach (decided 2026-05-26):** instead of a single atmospheric loop, the hero video is a 15-second multi-cut teaser composed of 5 short clips (3 seconds each) edited together. This matches the Apple/Spotify/Bandcamp landing pattern and carries the emotional weight that floating profile cards can't.

**Workflow:** Midjourney generates each key frame (the same style anchor as portraits applies — see top of this doc) → an image-to-video tool animates each one for 3 seconds → CapCut/DaVinci/iMovie stitches the 5 clips into one seamless loop → export as a single MP4.

**Tools (pick one I2V path):**
- Runway Gen-4 — paid, gold standard
- Kling 2.0 — cheaper, very natural motion (recommended)
- Luma Dream Machine — free tier sufficient for prototype
- Pika 2.1 — free tier limited

**Style anchor** (append to every MJ key-frame prompt):

> CineStill 800T tungsten film aesthetic with characteristic halation around lights, dimly lit interior, neon magenta and lime green accent lighting, soft atmospheric haze, 50mm cinema lens, shallow depth of field f/1.4, no recognizable face visible, slow cinematic feel --ar 16:9 --style raw --stylize 200 --v 7

### Clip 01 — Guitar hands

**MJ key frame:**

> Extreme close-up of a hand mid-strum on a sunburst Telecaster electric guitar, fingers blurred slightly with motion, neon magenta light spilling across the strings, fretboard partially in frame, vintage amp glow softly in deep background. [STYLE ANCHOR]

**I2V motion:**

> Subtle hand strums continue downward in slow motion, fingers blur slightly with movement, faint atmospheric haze drifts upward, neon lights flicker very gently, seamless 3-second loop, no scene change, no people walking into frame.

### Clip 02 — Vocalist mic close-up

**MJ key frame:**

> Extreme close-up of a vintage Shure SM58 cardioid microphone held by two hands close to lips, mouth slightly open mid-phrase (profile only, no eyes visible), pop filter blurred in foreground, lime green stage light spilling from left edge, dark club background out of focus. [STYLE ANCHOR]

**I2V motion:**

> Microphone subtle vibration as if singing, lips move very slightly, lime green light pulses gently with rhythm, soft atmospheric haze, slow motion, 3-second seamless loop.

### Clip 03 — Drumstick + cymbal

**MJ key frame:**

> Extreme close-up of a wooden drumstick striking a crash cymbal at the exact moment of impact, water droplets and dust splash dramatically off the metal surface, magenta and yellow stage lights reflecting on cymbal, deep black background. [STYLE ANCHOR]

**I2V motion:**

> Drumstick hits cymbal in slow motion, splash droplets fly outward radially, cymbal vibrates with shimmer, magenta light shimmer pulses, 3-second seamless loop.

### Clip 04 — Synth keyboard glow

**MJ key frame:**

> Top-down close-up of hands hovering over the keys of a vintage Roland Juno-60 synthesizer, fingers about to press a chord, magenta and cyan synth display LEDs glow brightly in the dark room, blue and pink reflections on the keys, no face visible. [STYLE ANCHOR]

**I2V motion:**

> Hand presses chord in slow motion, fingers settle on keys, LED display pulses gently as if music plays, soft glow expands and contracts, 3-second seamless loop.

### Clip 05 — Crowd silhouette

**MJ key frame:**

> Wide cinematic shot from behind a small audience at a basement music club, crowd hands raised in silhouette in foreground, blurred band silhouettes on small stage in background, neon purple and lime stage wash flooding the scene, atmospheric haze in air, no recognizable faces. [STYLE ANCHOR]

**I2V motion:**

> Slow drift camera moving forward through the crowd toward the stage, audience hands sway gently with music, neon stage lights pulse softly, atmospheric haze drifts, 3-second seamless loop, no cuts.

### Editing recipe (CapCut)

1. Import all 5 clip MP4s
2. Place in timeline order: 01 → 02 → 03 → 04 → 05
3. Trim each to 2.5–3 seconds
4. Add 200ms cross-fade between each clip
5. For seamless loop: last 500ms of clip 05 fades to 50% black, first 500ms of clip 01 fades from 50% black — so the MP4 loop point is invisible
6. Color grade: Cinematic preset + magenta tint +5 + vibrance +10
7. Add global film grain (Effects → Texture → Grain 0.3)

**Export specs:**
- Resolution: 1920×1080
- Frame rate: 30 fps
- Codec: H.264
- Bitrate: ~3500 kbps custom (target ≤ 4 MB total)
- Filename: `hero-loop.mp4`
- Export single still frame from clip 01 as `hero-poster.jpg`

### Final CTA loop (still single clip — keep simple)

CTA section uses one shot, no multi-cut needed:

**MJ key frame:**

> Wide cinematic shot of a young indie band silhouette on a small basement stage backlit by neon purple and lime stage wash, audience hands raised in soft-focus foreground, atmospheric haze, no individual faces recognizable. [STYLE ANCHOR]

**I2V motion:**

> Slow drift camera moving forward through the audience hands toward the stage, band silhouettes sway gently, neon stage lights pulse softly, no cuts, seamless 6-second loop.

**Output:** 1920×1080, H.264, ≤ 2 MB, `cta-loop.mp4`. Single still as `cta-poster.jpg`.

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
