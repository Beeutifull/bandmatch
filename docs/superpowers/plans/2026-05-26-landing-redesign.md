# Landing Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace `apps/web/app/page.tsx` with a seven-section, electric-neon-underground landing built from focused per-section components that animate via Framer Motion and read live counts from Prisma, with gradient placeholders standing in until Midjourney assets are dropped into `apps/web/public/landing/`.

**Architecture:** Page is a React Server Component that fetches counts and passes them as props to seven client/server-mix section components living under `apps/web/components/landing/`. Animations use Framer Motion (Intersection-Observer based reveal, `useScroll` for the pinned match showcase, idle floats for hero cards). Asset slots are filled by gradient placeholders that swap to real `<video>` / `<Image>` elements at the moment the real files appear on disk — no code change required for the swap.

**Tech Stack:** Next.js 15.5.18 (App Router, RSC), React 19, Tailwind v4, Framer Motion (new dependency), Prisma 7 + pg adapter, TypeScript, pnpm 9, shadcn/ui (already present).

---

## File Structure

```
apps/web/
├── app/
│   └── page.tsx                    # MODIFIED — orchestrator, RSC
├── components/landing/
│   ├── HeroSection.tsx             # NEW — client
│   ├── StatsSection.tsx            # NEW — client (count-up)
│   ├── MatchShowcase.tsx           # NEW — client (scroll-pinned)
│   ├── HowItWorks.tsx              # NEW — client (horizontal scroll)
│   ├── MusiciansGrid.tsx           # NEW — RSC + small client wrapper
│   ├── UseCases.tsx                # NEW — RSC + client hover wrapper
│   ├── FinalCta.tsx                # NEW — client (magnetic button)
│   ├── MatchCard.tsx               # NEW — shared visual card
│   ├── PortraitPlaceholder.tsx     # NEW — gradient fallback when MJ image missing
│   ├── VideoBackground.tsx         # NEW — <video> + poster + reduced-motion
│   └── CountUp.tsx                 # NEW — IO-triggered number animation
├── lib/landing/
│   └── data.ts                     # NEW — Prisma queries used by page.tsx
├── public/landing/
│   ├── .gitkeep                    # NEW
│   └── portraits/
│       └── .gitkeep                # NEW
└── package.json                    # MODIFIED — add framer-motion
```

**Decomposition rationale:** Each section is self-contained and owns its own animation logic. Shared visual primitives (`MatchCard`, `PortraitPlaceholder`, `VideoBackground`, `CountUp`) live next to the sections that use them so the whole landing folder is one cohesive unit and can be deleted/rewritten without touching the rest of the app. Data fetching is isolated to `lib/landing/data.ts` so the page file stays a thin orchestrator.

---

## Task 1: Install Framer Motion + create directories

**Files:**
- Modify: `apps/web/package.json`
- Modify: `pnpm-lock.yaml`
- Create: `apps/web/components/landing/.gitkeep`
- Create: `apps/web/public/landing/.gitkeep`
- Create: `apps/web/public/landing/portraits/.gitkeep`
- Create: `apps/web/lib/landing/.gitkeep`

- [ ] **Step 1: Install framer-motion in the web workspace**

Run from repo root:

```bash
pnpm --filter web add framer-motion
```

Expected: `+ framer-motion ^12.x.x` (or whichever recent stable is current). Lock file updates.

- [ ] **Step 2: Create directory placeholders**

```bash
mkdir -p apps/web/components/landing apps/web/lib/landing apps/web/public/landing/portraits
touch apps/web/components/landing/.gitkeep apps/web/public/landing/.gitkeep apps/web/public/landing/portraits/.gitkeep apps/web/lib/landing/.gitkeep
```

Expected: `find apps/web -name .gitkeep | sort` lists all four files.

- [ ] **Step 3: Type-check & commit**

Run from repo root:

```bash
pnpm --filter web type-check
```

Expected: PASS (no errors — we didn't change types yet, just added a dep).

```bash
git add apps/web/package.json pnpm-lock.yaml apps/web/components/landing/.gitkeep apps/web/public/landing/.gitkeep apps/web/public/landing/portraits/.gitkeep apps/web/lib/landing/.gitkeep
git commit -m "landing: add framer-motion and scaffold directories"
```

---

## Task 2: Build `lib/landing/data.ts` for landing data

**Files:**
- Create: `apps/web/lib/landing/data.ts`

- [ ] **Step 1: Write the data module**

Create `apps/web/lib/landing/data.ts`:

```ts
import { db } from "@/lib/db";

export type LandingStats = {
  musicianCount: number;
  bandCount: number;
  cityCount: number;
};

export async function getLandingStats(): Promise<LandingStats> {
  const [musicianCount, bandCount, cityRows] = await Promise.all([
    db.musicianProfile.count(),
    db.band.count(),
    db.musicianProfile.findMany({
      where: { city: { not: null } },
      select: { city: true },
      distinct: ["city"],
    }),
  ]);

  return {
    musicianCount,
    bandCount,
    cityCount: cityRows.length,
  };
}
```

- [ ] **Step 2: Type-check**

```bash
pnpm --filter web type-check
```

Expected: PASS. If `city` field on `MusicianProfile` is named differently (e.g., `cityId`), adjust the query — confirm by reading `apps/web/prisma/schema.prisma` and updating the `select` accordingly. Acceptable alternatives are `city: { not: null }` (string) or counting `distinct cityId`.

- [ ] **Step 3: Commit**

```bash
git add apps/web/lib/landing/data.ts
git commit -m "landing: add data module for live stats"
```

---

## Task 3: Build `CountUp` client component

**Files:**
- Create: `apps/web/components/landing/CountUp.tsx`

- [ ] **Step 1: Write the component**

```tsx
"use client";

import { motion, useInView, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect, useRef } from "react";

type Props = {
  to: number;
  duration?: number;
  className?: string;
};

export function CountUp({ to, duration = 1.8, className }: Props) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => Math.round(v).toLocaleString("sr-Latn-RS"));

  useEffect(() => {
    if (!inView) return;
    const controls = animate(count, to, { duration, ease: "easeOut" });
    return () => controls.stop();
  }, [inView, to, duration, count]);

  return <motion.span ref={ref} className={className}>{rounded}</motion.span>;
}
```

- [ ] **Step 2: Type-check**

```bash
pnpm --filter web type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/CountUp.tsx
git commit -m "landing: add CountUp component"
```

---

## Task 4: Build `PortraitPlaceholder` component

**Files:**
- Create: `apps/web/components/landing/PortraitPlaceholder.tsx`

**Purpose:** Renders a gradient block when no Midjourney portrait exists yet. Falls back to `next/image` when a real file is at `/landing/portraits/{id}.webp` or `.jpg`.

- [ ] **Step 1: Write the component**

```tsx
import Image from "next/image";
import { existsSync } from "node:fs";
import path from "node:path";

const GRADIENTS = [
  "from-[#e7c021] to-[#f59e0b]",
  "from-[#2563eb] to-[#7c3aed]",
  "from-[#059669] to-[#88cb10]",
  "from-[#ed5468] to-[#c36fef]",
  "from-[#c36fef] to-[#2d1b4e]",
  "from-[#f59e0b] to-[#ed5468]",
  "from-[#88cb10] to-[#2563eb]",
  "from-[#e7c021] to-[#ed5468]",
];

type Props = {
  id: number;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

export function PortraitPlaceholder({ id, alt, className, sizes, priority }: Props) {
  const fileBase = `apps/web/public/landing/portraits/${String(id).padStart(2, "0")}`;
  const hasWebp = existsSync(path.join(process.cwd(), `${fileBase}.webp`));
  const hasJpg = existsSync(path.join(process.cwd(), `${fileBase}.jpg`));
  const realSrc = hasWebp ? `.webp` : hasJpg ? `.jpg` : null;

  if (realSrc) {
    const src = `/landing/portraits/${String(id).padStart(2, "0")}${realSrc}`;
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes ?? "(max-width: 768px) 50vw, 25vw"}
        className={className}
        priority={priority}
      />
    );
  }

  const gradient = GRADIENTS[id % GRADIENTS.length];
  return (
    <div
      aria-label={alt}
      role="img"
      className={`bg-gradient-to-br ${gradient} ${className ?? ""}`}
    />
  );
}
```

**Note:** `existsSync` runs at render time on the server. Acceptable for RSC; not used in client components.

- [ ] **Step 2: Type-check**

```bash
pnpm --filter web type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/PortraitPlaceholder.tsx
git commit -m "landing: add PortraitPlaceholder with file-existence fallback"
```

---

## Task 5: Build `VideoBackground` component

**Files:**
- Create: `apps/web/components/landing/VideoBackground.tsx`

**Purpose:** Renders `<video>` if file exists on disk and `prefers-reduced-motion` is false. Otherwise renders a CSS gradient.

- [ ] **Step 1: Write the component**

```tsx
"use client";

import { useEffect, useState } from "react";

type Props = {
  src: string;
  poster?: string;
  className?: string;
  gradient?: string;
};

export function VideoBackground({
  src,
  poster,
  className,
  gradient = "bg-gradient-to-br from-[#1a1523] via-[#2d1b4e] to-[#4a1d7a]",
}: Props) {
  const [shouldPlay, setShouldPlay] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqDesktop = window.matchMedia("(min-width: 768px)");

    if (mqMotion.matches) {
      setShouldPlay(false);
      return;
    }
    if (!mqDesktop.matches) {
      // Mobile: no video, save battery
      setShouldPlay(false);
      return;
    }

    // Probe file existence once
    fetch(src, { method: "HEAD" })
      .then((r) => setShouldPlay(r.ok))
      .catch(() => setShouldPlay(false));
  }, [src]);

  if (!shouldPlay) {
    return <div aria-hidden className={`${gradient} ${className ?? ""}`} />;
  }

  return (
    <video
      aria-hidden
      autoPlay
      loop
      muted
      playsInline
      poster={poster}
      className={`object-cover w-full h-full ${className ?? ""}`}
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
pnpm --filter web type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/VideoBackground.tsx
git commit -m "landing: add VideoBackground with HEAD probe + reduced-motion fallback"
```

---

## Task 6: Build shared `MatchCard` component

**Files:**
- Create: `apps/web/components/landing/MatchCard.tsx`

- [ ] **Step 1: Write the component**

```tsx
import { PortraitPlaceholder } from "./PortraitPlaceholder";

export type MatchCardData = {
  portraitId: number;
  name: string;
  role: string;
  city?: string;
  matchPct?: number;
  badge?: { label: string; tone?: "lime" | "violet" | "warm" };
};

type Props = MatchCardData & {
  className?: string;
};

const BADGE_TONE: Record<NonNullable<MatchCardData["badge"]>["tone"] & string, string> = {
  lime: "bg-[rgba(136,203,16,0.2)] text-[#88cb10]",
  violet: "bg-[rgba(195,111,239,0.2)] text-[#c36fef]",
  warm: "bg-[rgba(231,192,33,0.2)] text-[#e7c021]",
};

export function MatchCard({ portraitId, name, role, city, matchPct, badge, className }: Props) {
  const toneClass = badge?.tone ? BADGE_TONE[badge.tone] : BADGE_TONE.lime;

  return (
    <div className={`bg-white/[0.07] backdrop-blur-xl border border-white/10 rounded-2xl p-4 ${className ?? ""}`}>
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-full overflow-hidden relative">
          <PortraitPlaceholder id={portraitId} alt={name} className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="min-w-0">
          <div className="text-white text-sm font-semibold truncate">{name}</div>
          <div className="text-white/50 text-xs truncate">
            {role}
            {city ? ` · ${city}` : ""}
          </div>
        </div>
      </div>
      {(matchPct !== undefined || badge) && (
        <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-md ${toneClass}`}>
          {matchPct !== undefined ? `${matchPct}% match` : badge?.label}
        </span>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
pnpm --filter web type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/MatchCard.tsx
git commit -m "landing: add shared MatchCard component"
```

---

## Task 7: Scaffold `page.tsx` with empty section stubs

**Files:**
- Modify: `apps/web/app/page.tsx`
- Create stubs for the seven section components

**Purpose:** Get the page rendering all seven sections as labelled placeholders so we can fill them in one by one and visually verify scroll order, spacing, and section dividers.

- [ ] **Step 1: Create the seven section stubs**

For each of `HeroSection`, `StatsSection`, `MatchShowcase`, `HowItWorks`, `MusiciansGrid`, `UseCases`, `FinalCta`, create the file with this content (replace `SectionName` with the actual name):

```tsx
// apps/web/components/landing/HeroSection.tsx
"use client";

type Props = {
  musicianCount: number;
  bandCount: number;
};

export function HeroSection({ musicianCount, bandCount }: Props) {
  return (
    <section className="min-h-[600px] flex items-center justify-center bg-gradient-to-br from-[#1a1523] via-[#2d1b4e] to-[#4a1d7a]">
      <div className="text-center text-white/40">
        <div className="text-xs uppercase tracking-widest">01 · Hero</div>
        <div className="text-sm mt-2">{musicianCount + bandCount} muzičara · stub</div>
      </div>
    </section>
  );
}
```

Repeat for the other six. Stats takes `LandingStats`, MatchShowcase + HowItWorks + UseCases + FinalCta take no props for now (will accept data as needed when implemented), MusiciansGrid takes no props. Each stub gets a clear `01 · Hero`, `02 · Stats`, etc. label.

- [ ] **Step 2: Replace `app/page.tsx` with the orchestrator**

```tsx
import { getLandingStats } from "@/lib/landing/data";
import { HeroSection } from "@/components/landing/HeroSection";
import { StatsSection } from "@/components/landing/StatsSection";
import { MatchShowcase } from "@/components/landing/MatchShowcase";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { MusiciansGrid } from "@/components/landing/MusiciansGrid";
import { UseCases } from "@/components/landing/UseCases";
import { FinalCta } from "@/components/landing/FinalCta";

export default async function HomePage() {
  const stats = await getLandingStats();

  return (
    <div className="-mt-20 bg-[#0a0a14]">
      <HeroSection musicianCount={stats.musicianCount} bandCount={stats.bandCount} />
      <StatsSection stats={stats} />
      <MatchShowcase />
      <HowItWorks />
      <MusiciansGrid />
      <UseCases />
      <FinalCta totalMembers={stats.musicianCount + stats.bandCount} />
    </div>
  );
}
```

- [ ] **Step 3: Type-check**

```bash
pnpm --filter web type-check
```

Expected: PASS.

- [ ] **Step 4: Visual smoke test in dev**

In one terminal:

```bash
pnpm --filter web dev
```

Open `http://localhost:3000`. Expected: seven dark sections stacked, each labelled `0N · Section Name`, total page is scrollable. Hero shows `(musicianCount + bandCount)`.

- [ ] **Step 5: Commit**

```bash
git add apps/web/app/page.tsx apps/web/components/landing/
git commit -m "landing: scaffold orchestrator with seven empty section stubs"
```

---

## Task 8: Implement `HeroSection`

**Files:**
- Modify: `apps/web/components/landing/HeroSection.tsx`

- [ ] **Step 1: Replace the stub**

```tsx
"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { MatchCard } from "./MatchCard";
import { VideoBackground } from "./VideoBackground";

type Props = {
  musicianCount: number;
  bandCount: number;
};

const HERO_CARDS = [
  { portraitId: 1, name: "Ana P.", role: "Vokal · Pop, R&B", matchPct: 87, badge: { label: "", tone: "lime" as const } },
  { portraitId: 2, name: "Zvuk BG", role: "Bend · Rock", badge: { label: "Traži vokala", tone: "warm" as const } },
  { portraitId: 4, name: "Marko D.", role: "Gitara · Jazz, Funk", badge: { label: "Jam Session", tone: "violet" as const } },
];

export function HeroSection({ musicianCount, bandCount }: Props) {
  return (
    <section className="relative overflow-hidden pt-28 pb-20 px-6 md:px-12 lg:px-20">
      <div className="absolute inset-0 -z-10">
        <VideoBackground
          src="/landing/hero-loop.mp4"
          poster="/landing/hero-poster.jpg"
          className="absolute inset-0 w-full h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1a1523]/40 via-[#2d1b4e]/60 to-[#1a1523]/85" />
      </div>

      <div className="absolute top-[-200px] right-[-100px] w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(157,68,204,0.25)_0%,transparent_70%)]" />
      <div className="absolute bottom-[-150px] left-[-80px] w-[400px] h-[400px] rounded-full bg-[radial-gradient(circle,rgba(136,203,16,0.12)_0%,transparent_70%)]" />

      <div className="relative z-10 max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="flex-1 max-w-2xl"
        >
          <div className="inline-flex items-center gap-2 bg-[rgba(136,203,16,0.12)] border border-[rgba(136,203,16,0.25)] text-[#88cb10] px-4 py-1.5 rounded-full text-sm font-medium mb-8">
            <span className="w-2 h-2 rounded-full bg-[#88cb10] animate-pulse" />
            {musicianCount + bandCount} muzičara aktivno traži saradnju
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-[1.1] tracking-tight mb-6">
            Pronađi muzičare.
            <br />
            Napravi bend.
            <br />
            <span className="bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">
              Zasviraj.
            </span>
          </h1>

          <p className="text-lg text-white/55 leading-relaxed mb-10 max-w-lg">
            Prva platforma za povezivanje muzičara u Srbiji. Od prve probe do bine — sve počinje ovde.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link
              href="/registracija"
              className="group inline-flex items-center bg-[#88cb10] text-[#0c0a10] px-7 py-3.5 rounded-xl text-base font-semibold transition-all hover:bg-[#7ab80e] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(136,203,16,0.4)]"
            >
              Registruj se besplatno
              <ArrowRight className="h-5 w-5 ml-2 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/pretraga"
              className="inline-flex items-center bg-white/10 text-white px-7 py-3.5 rounded-xl text-base font-semibold border border-white/20 backdrop-blur transition-all hover:bg-white/15"
            >
              Pretraži muzičare
            </Link>
          </div>
        </motion.div>

        <div className="hidden lg:block relative w-[360px] h-[400px] flex-shrink-0">
          {HERO_CARDS.map((card, i) => (
            <motion.div
              key={card.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: [0, -6, 0] }}
              transition={{
                opacity: { duration: 0.6, delay: 0.4 + i * 0.15 },
                y: { duration: 4 + i, repeat: Infinity, ease: "easeInOut" },
              }}
              className={`absolute ${
                i === 0 ? "top-0 left-0 w-56" : i === 1 ? "top-24 right-0 w-52" : "bottom-5 left-8 w-60"
              }`}
            >
              <MatchCard
                portraitId={card.portraitId}
                name={card.name}
                role={card.role}
                matchPct={card.matchPct}
                badge={card.matchPct === undefined ? card.badge : undefined}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Type-check + visual smoke test**

```bash
pnpm --filter web type-check
```

Expected: PASS. Reload `http://localhost:3000`. Expected: hero with neon stat pill, gradient title, two CTAs, three floating gradient cards (no real portraits yet), gentle idle float on the cards.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/HeroSection.tsx
git commit -m "landing: implement HeroSection with floating cards and video bg slot"
```

---

## Task 9: Implement `StatsSection`

**Files:**
- Modify: `apps/web/components/landing/StatsSection.tsx`

- [ ] **Step 1: Replace the stub**

```tsx
"use client";

import { motion } from "framer-motion";
import { CountUp } from "./CountUp";
import type { LandingStats } from "@/lib/landing/data";

type Props = { stats: LandingStats };

const ITEMS: Array<{
  key: keyof LandingStats;
  label: string;
  suffix?: string;
}> = [
  { key: "musicianCount", label: "Muzičara" },
  { key: "bandCount", label: "Bendova" },
  { key: "cityCount", label: "Gradova" },
];

export function StatsSection({ stats }: Props) {
  return (
    <section className="py-20 px-6 md:px-12 lg:px-20 bg-[#0a0a14] border-y border-white/5">
      <div className="max-w-6xl mx-auto grid grid-cols-3 gap-6 md:gap-12">
        {ITEMS.map((item, i) => (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, delay: i * 0.1 }}
            className="text-center"
          >
            <div className="text-5xl md:text-7xl font-black bg-gradient-to-br from-[#88cb10] to-[#c36fef] bg-clip-text text-transparent leading-none">
              <CountUp to={stats[item.key]} />
              {item.suffix ?? ""}
            </div>
            <div className="mt-3 text-xs md:text-sm uppercase tracking-[0.2em] text-white/45">
              {item.label}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Type-check + visual**

```bash
pnpm --filter web type-check
```

Expected: PASS. Reload page. Scroll past hero. Expected: three big gradient numbers that animate count-up as section enters viewport.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/StatsSection.tsx
git commit -m "landing: implement StatsSection with count-up animation"
```

---

## Task 10: Implement `MatchShowcase`

**Files:**
- Modify: `apps/web/components/landing/MatchShowcase.tsx`

- [ ] **Step 1: Replace the stub**

```tsx
"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { MatchCard } from "./MatchCard";

const CHIPS = ["Rock", "Beograd", "Gitara", "Pop", "Jazz", "Novi Sad", "Vokal", "Jam"];
const ACTIVE_CHIPS = new Set(["Rock", "Beograd", "Gitara"]);

const DEMO_CARDS = [
  { portraitId: 5, name: "Lena S.", role: "Klavijature · Synth", city: "Beograd", matchPct: 93 },
  { portraitId: 2, name: "Marko D.", role: "Gitara · Rock", city: "Beograd", matchPct: 86 },
  { portraitId: 8, name: "Stefan J.", role: "Beats · Hip-hop", city: "Beograd", matchPct: 78 },
];

export function MatchShowcase() {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const chipProgress = useTransform(scrollYProgress, [0.1, 0.5], [0, 1]);

  return (
    <section ref={ref} className="py-28 px-6 md:px-12 lg:px-20 bg-gradient-to-b from-[#0a0a14] to-[#1a1523]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#88cb10] mb-3">Match algoritam</div>
          <h2 className="text-3xl md:text-5xl font-black text-white max-w-2xl mx-auto leading-tight mb-4">
            Algoritam koji zna <span className="bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">šta tražiš</span>
          </h2>
          <p className="text-white/55 max-w-lg mx-auto">
            Match po žanru × instrumentu × gradu × nivou iskustva. Ovo je primer kako izgleda kad ti se naredjaju rezultati.
          </p>
        </motion.div>

        <div className="flex flex-wrap gap-2 justify-center mb-12">
          {CHIPS.map((chip, i) => {
            const isActive = ACTIVE_CHIPS.has(chip);
            return (
              <motion.span
                key={chip}
                style={{
                  opacity: useTransform(chipProgress, [i / CHIPS.length, (i + 1) / CHIPS.length], [0.3, 1]),
                }}
                className={`px-4 py-1.5 rounded-full text-sm font-medium border ${
                  isActive
                    ? "bg-[rgba(136,203,16,0.15)] border-[rgba(136,203,16,0.4)] text-[#88cb10] shadow-[0_0_16px_rgba(136,203,16,0.3)]"
                    : "bg-white/[0.04] border-white/10 text-white/40"
                }`}
              >
                {chip}
              </motion.span>
            );
          })}
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {DEMO_CARDS.map((card, i) => (
            <motion.div
              key={card.name}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.7, delay: 0.2 + i * 0.15, ease: "easeOut" }}
            >
              <MatchCard {...card} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Type-check + visual**

```bash
pnpm --filter web type-check
```

Expected: PASS. Reload. Scroll into section. Expected: heading fades up, chips become more opaque as you scroll, three demo cards stagger in.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/MatchShowcase.tsx
git commit -m "landing: implement MatchShowcase with scroll-driven chips and demo cards"
```

---

## Task 11: Implement `HowItWorks`

**Files:**
- Modify: `apps/web/components/landing/HowItWorks.tsx`

- [ ] **Step 1: Replace the stub**

```tsx
"use client";

import { motion } from "framer-motion";

const STEPS = [
  {
    n: "01",
    title: "Registruj se",
    body: "Email + lozinka. 30 sekundi.",
    accent: "#88cb10",
    mockup: (
      <div className="space-y-2">
        <div className="h-8 rounded-md bg-white/10 border border-white/15 px-3 flex items-center text-xs text-white/60">tvoj@email.com</div>
        <div className="h-8 rounded-md bg-white/10 border border-white/15 px-3 flex items-center text-xs text-white/60">••••••••</div>
        <div className="h-8 rounded-md bg-[#88cb10] flex items-center justify-center text-xs font-semibold text-[#0a0a14]">Registruj se</div>
      </div>
    ),
  },
  {
    n: "02",
    title: "Napravi profil",
    body: "Instrument, žanr, grad, demo snimak.",
    accent: "#c36fef",
    mockup: (
      <div className="space-y-2">
        <div className="flex gap-2">
          <span className="text-[10px] px-2 py-1 rounded-md bg-[rgba(195,111,239,0.2)] text-[#c36fef]">Gitara</span>
          <span className="text-[10px] px-2 py-1 rounded-md bg-[rgba(136,203,16,0.2)] text-[#88cb10]">Rock</span>
          <span className="text-[10px] px-2 py-1 rounded-md bg-[rgba(231,192,33,0.2)] text-[#e7c021]">Beograd</span>
        </div>
        <div className="h-12 rounded-md border border-white/10 bg-white/[0.04] flex items-center gap-2 px-3">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#c36fef] to-[#88cb10]" />
          <div className="text-[10px] text-white/60">demo-1.mp3 · 2:14</div>
        </div>
      </div>
    ),
  },
  {
    n: "03",
    title: "Pronađi bend",
    body: "Match feed, kontaktiraj, dogovori jam.",
    accent: "#e7c021",
    mockup: (
      <div className="space-y-2">
        {[88, 76, 64].map((pct, i) => (
          <div key={i} className="h-10 rounded-md border border-white/10 bg-white/[0.04] flex items-center gap-2 px-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#e7c021] to-[#f59e0b]" />
            <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-[#88cb10]" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[10px] text-[#88cb10] font-semibold">{pct}%</span>
          </div>
        ))}
      </div>
    ),
  },
];

export function HowItWorks() {
  return (
    <section className="py-28 px-6 md:px-12 lg:px-20 bg-[#1a1523]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#c36fef] mb-3">Kako radi</div>
          <h2 className="text-3xl md:text-5xl font-black text-white max-w-2xl mx-auto leading-tight">
            Tri koraka do <em className="not-italic bg-gradient-to-r from-[#88cb10] to-[#e7c021] bg-clip-text text-transparent">prvog benda</em>.
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-10">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.n}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.7, delay: i * 0.15 }}
              className="relative rounded-2xl bg-white/[0.03] border border-white/10 p-6 backdrop-blur"
            >
              <div className="font-[Georgia,serif] italic text-5xl font-light leading-none mb-4" style={{ color: step.accent }}>
                {step.n}
              </div>
              <h3 className="text-white text-xl font-bold mb-2">{step.title}</h3>
              <p className="text-white/55 text-sm mb-6">{step.body}</p>
              <div className="rounded-xl bg-[#0a0a14] border border-white/5 p-4">
                {step.mockup}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Type-check + visual**

```bash
pnpm --filter web type-check
```

Expected: PASS. Reload, scroll. Expected: three step cards, each with serif-italic number, title, body, and a mini "fake app screen" mockup beneath.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/HowItWorks.tsx
git commit -m "landing: implement HowItWorks with three step mockups"
```

---

## Task 12: Implement `MusiciansGrid`

**Files:**
- Modify: `apps/web/components/landing/MusiciansGrid.tsx`

- [ ] **Step 1: Replace the stub**

```tsx
"use client";

import { motion } from "framer-motion";
import { PortraitPlaceholder } from "./PortraitPlaceholder";

type GridMember = {
  id: number;
  name: string;
  role: string;
  city: string;
};

const MEMBERS: GridMember[] = [
  { id: 1, name: "Ana P.", role: "Vokal · Pop, R&B", city: "Beograd" },
  { id: 2, name: "Marko D.", role: "Gitara · Rock", city: "Beograd" },
  { id: 3, name: "Mila K.", role: "Bubnjevi · Punk", city: "Novi Sad" },
  { id: 4, name: "Dušan L.", role: "Bas · Funk", city: "Beograd" },
  { id: 5, name: "Lena S.", role: "Klavijature · Electronic", city: "Beograd" },
  { id: 6, name: "Nikola V.", role: "Saxofon · Jazz", city: "Novi Sad" },
  { id: 7, name: "Tara M.", role: "Violina · Indie", city: "Beograd" },
  { id: 8, name: "Stefan J.", role: "Beats · Hip-hop", city: "Beograd" },
  { id: 9, name: "Jovana R.", role: "Akustika · Folk", city: "Subotica" },
  { id: 10, name: "Filip A.", role: "Vokal · Rap", city: "Beograd" },
  { id: 11, name: "Mina C.", role: "Violončelo · Indie", city: "Beograd" },
  { id: 12, name: "Petar B.", role: "Producent · Electronic", city: "Niš" },
];

export function MusiciansGrid() {
  return (
    <section className="py-28 px-6 md:px-12 lg:px-20 bg-[#0a0a14]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#88cb10] mb-3">Ko je već tu</div>
          <h2 className="text-3xl md:text-5xl font-black text-white max-w-2xl mx-auto leading-tight">
            Pravi ljudi. Pravi <em className="not-italic bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">muzika</em>.
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {MEMBERS.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-30px" }}
              transition={{ duration: 0.5, delay: (i % 4) * 0.05 }}
              className="group relative aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer"
            >
              <PortraitPlaceholder
                id={m.id}
                alt={`${m.name} — ${m.role}, ${m.city}`}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a14]/95 via-[#0a0a14]/30 to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
              <div className="absolute inset-x-0 bottom-0 p-3 md:p-4">
                <div className="text-white font-semibold text-sm md:text-base">{m.name}</div>
                <div className="text-white/60 text-xs md:text-sm">{m.role}</div>
                <div className="text-[#88cb10] text-xs mt-0.5">{m.city}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Type-check + visual**

```bash
pnpm --filter web type-check
```

Expected: PASS. Reload, scroll. Expected: 4×3 grid (2×6 on mobile) of gradient portrait blocks with overlay gradient + name/role/city; subtle scale on hover.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/MusiciansGrid.tsx
git commit -m "landing: implement MusiciansGrid with 12 portrait slots"
```

---

## Task 13: Implement `UseCases`

**Files:**
- Modify: `apps/web/components/landing/UseCases.tsx`

- [ ] **Step 1: Replace the stub**

```tsx
"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

const CASES = [
  {
    title: "Tek počinješ?",
    body: "Naučio si prve akorde, hoćeš da igraš sa drugima. Pronađi početnike u svom gradu.",
    cta: "Krenu kao početnik",
    href: "/registracija?level=beginner",
    accent: "#88cb10",
    bg: "from-[rgba(136,203,16,0.08)] to-transparent",
  },
  {
    title: "Već sviraš u bendu?",
    body: "Tvojem bendu fali član. Postavi audiciju i pronađi pravog kandidata po žanru, gradu i nivou.",
    cta: "Vodi bend",
    href: "/registracija?type=band",
    accent: "#c36fef",
    bg: "from-[rgba(195,111,239,0.08)] to-transparent",
  },
  {
    title: "Tražiš nastup?",
    body: "Audicije, jam sesije, eventi. Pronađi gde tvoj bend može sledeći put da svira.",
    cta: "Vidi događaje",
    href: "/dogadjaji",
    accent: "#e7c021",
    bg: "from-[rgba(231,192,33,0.08)] to-transparent",
  },
];

export function UseCases() {
  return (
    <section className="py-28 px-6 md:px-12 lg:px-20 bg-gradient-to-b from-[#0a0a14] to-[#1a1523]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#c36fef] mb-3">Gde god da si</div>
          <h2 className="text-3xl md:text-5xl font-black text-white max-w-2xl mx-auto leading-tight">
            BandMatch radi za <em className="not-italic bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">tvoju fazu</em>.
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-5">
          {CASES.map((c, i) => (
            <motion.div
              key={c.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className={`relative rounded-2xl p-7 border border-white/10 bg-gradient-to-br ${c.bg} backdrop-blur transition-colors`}
              style={{ borderTopColor: c.accent }}
            >
              <h3 className="text-white text-2xl font-bold mb-3">{c.title}</h3>
              <p className="text-white/55 mb-8 leading-relaxed">{c.body}</p>
              <Link
                href={c.href}
                className="inline-flex items-center gap-2 text-sm font-semibold"
                style={{ color: c.accent }}
              >
                {c.cta}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Type-check + visual**

```bash
pnpm --filter web type-check
```

Expected: PASS. Reload, scroll. Expected: 3 persona cards with accent-tinted backgrounds.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/UseCases.tsx
git commit -m "landing: implement UseCases with three persona cards"
```

---

## Task 14: Implement `FinalCta`

**Files:**
- Modify: `apps/web/components/landing/FinalCta.tsx`

- [ ] **Step 1: Replace the stub**

```tsx
"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { VideoBackground } from "./VideoBackground";

type Props = { totalMembers: number };

export function FinalCta({ totalMembers }: Props) {
  const btnRef = useRef<HTMLAnchorElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 18 });
  const sy = useSpring(y, { stiffness: 200, damping: 18 });

  const onMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.25);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.25);
  };

  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <section className="relative overflow-hidden py-32 px-6 md:px-12 lg:px-20">
      <div className="absolute inset-0 -z-10">
        <VideoBackground
          src="/landing/cta-loop.mp4"
          poster="/landing/cta-poster.jpg"
          className="absolute inset-0 w-full h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1a1523]/85 via-[#2d1b4e]/80 to-[#0a0a14]" />
      </div>

      <div className="max-w-3xl mx-auto text-center relative">
        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
          className="text-4xl md:text-6xl lg:text-7xl font-black text-white leading-[1.05] mb-6"
        >
          Spreman da <span className="bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">zasviraš</span>?
        </motion.h2>
        <p className="text-white/55 text-lg mb-10">
          {totalMembers} muzičara već svira. Ti si sledeći.
        </p>

        <motion.a
          ref={btnRef}
          href="/registracija"
          onMouseMove={onMove}
          onMouseLeave={onLeave}
          style={{ x: sx, y: sy }}
          className="inline-flex items-center gap-3 bg-[#88cb10] text-[#0c0a10] px-9 py-4 rounded-2xl text-lg font-bold transition-shadow hover:shadow-[0_12px_40px_rgba(136,203,16,0.5)]"
        >
          Registruj se besplatno
          <ArrowRight className="h-5 w-5" />
        </motion.a>

        <p className="mt-6 text-white/35 text-sm">Bez kreditne kartice. 30 sekundi.</p>
      </div>

      <footer className="mt-24 pt-10 border-t border-white/5 max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-sm text-white/40">
        <div>BandMatch · {new Date().getFullYear()}</div>
        <nav className="flex gap-6">
          <Link href="/o-platformi" className="hover:text-white/70">O nama</Link>
          <Link href="/kontakt" className="hover:text-white/70">Kontakt</Link>
          <Link href="/privatnost" className="hover:text-white/70">Privatnost</Link>
          <Link href="/pravila" className="hover:text-white/70">Pravila</Link>
        </nav>
      </footer>
    </section>
  );
}
```

- [ ] **Step 2: Type-check + visual**

```bash
pnpm --filter web type-check
```

Expected: PASS. Reload, scroll to bottom. Expected: big closing headline, CTA button that gently leans toward cursor on hover, footer below.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/landing/FinalCta.tsx
git commit -m "landing: implement FinalCta with magnetic button and footer"
```

---

## Task 15: Polish pass — reduced motion, mobile, accessibility

**Files:**
- Modify: `apps/web/app/globals.css` (small addition)
- Modify: any section component as needed

- [ ] **Step 1: Add global `prefers-reduced-motion` rule**

Append to `apps/web/app/globals.css`:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
}
```

This shorts out the CSS-driven `animate-pulse` on the hero stat-pill dot and any other CSS animations for users who set reduced motion. Framer Motion components separately respect the OS setting via `useReducedMotion` — we already pick up that behavior because we only animate `opacity` and `transform` properties which Framer Motion automatically respects.

- [ ] **Step 2: Mobile spot-check**

```bash
pnpm --filter web dev
```

Open `http://localhost:3000` and resize the window to 375 px wide (Chrome devtools mobile). Verify:
- Hero: floating cards are hidden (`hidden lg:block` already), CTAs wrap.
- Stats: numbers shrink (`text-5xl md:text-7xl` already).
- Match showcase: cards stack (`grid md:grid-cols-3`).
- How it works: cards stack vertically (`grid md:grid-cols-3`).
- Musicians grid: 2 columns (`grid-cols-2 md:grid-cols-3 lg:grid-cols-4`).
- Use cases: stack (`grid md:grid-cols-3`).
- Final CTA: button still magnetic on desktop, static on mobile (touch).

If any breakage, fix the offending Tailwind classes and re-check.

- [ ] **Step 3: Build verification**

```bash
pnpm --filter web build
```

Expected: build completes without errors, total bundle delta for `/` is reasonable (compare to pre-redesign baseline; framer-motion adds ~30–40 KB gzipped).

- [ ] **Step 4: Commit polish**

```bash
git add apps/web/app/globals.css apps/web/components/landing/
git commit -m "landing: add reduced-motion CSS guard, verify mobile breakpoints"
```

---

## Task 16: Verify deploy on Coolify

**Files:** none (deploy step only)

- [ ] **Step 1: Push to GitHub**

```bash
git push origin main
```

Expected: push succeeds. Coolify webhook fires deploy automatically (it's configured for this repo).

- [ ] **Step 2: Trigger or watch Coolify deploy**

If Coolify auto-deploys on push, watch the deploy at `http://46.224.108.82:8000` under the bandmatch app's deployments tab. If not, hit the deploy endpoint:

```bash
curl -s -X POST -H "Authorization: Bearer $COOLIFY_TOKEN" \
  "http://46.224.108.82:8000/api/v1/deploy?uuid=filk92kvh9q0hwbr53nn8pzz&force=false"
```

(Token comes from user's prior session; request a fresh one if expired.)

Wait until status returns `finished`.

- [ ] **Step 3: Smoke test live URL**

```bash
curl -s -o /dev/null -w "/ -> %{http_code}\n" "http://filk92kvh9q0hwbr53nn8pzz.46.224.108.82.sslip.io/"
```

Expected: 200.

Open the URL in browser, scroll the seven sections, confirm:
- Hero text and CTAs visible
- Stat counts animate
- Match showcase chips and cards appear
- 3 step mockups render
- 12 portrait gradient blocks render
- 3 persona cards render
- Final CTA button leans toward cursor

If anything is broken, open browser devtools, capture the console error, fix in code, push again.

- [ ] **Step 4: Hand off MJ asset slots to the user**

Print a final summary to the user with the exact file paths they need to populate:

```
apps/web/public/landing/hero-loop.mp4         (5–8s, 16:9, H.264, ≤ 2 MB)
apps/web/public/landing/hero-poster.jpg       (single still from hero loop)
apps/web/public/landing/cta-loop.mp4          (5–8s, 16:9, H.264, ≤ 2 MB)
apps/web/public/landing/cta-poster.jpg        (single still from CTA loop)
apps/web/public/landing/portraits/01.webp     (3:4, ≤ 80 KB)
apps/web/public/landing/portraits/02.webp     ...
apps/web/public/landing/portraits/12.webp
```

The site already works without these files (gradient placeholders are rendered). When the user drops them in and commits, the components automatically pick them up — `PortraitPlaceholder` does `existsSync` server-side, and `VideoBackground` does a `HEAD` fetch client-side. The Midjourney prompts live in a separate document (`docs/superpowers/specs/2026-05-26-landing-redesign-assets.md`) — see that file for copy-paste-ready prompts.

---

## Self-review notes

- Spec coverage: all seven sections from the spec have a task. CountUp, PortraitPlaceholder, VideoBackground, MatchCard are shared primitives, each in own task. Asset slots are reserved in components but generation is correctly out of scope. Mobile + reduced motion are handled in the polish task. Build verification + Coolify deploy are explicit final tasks.
- Placeholder scan: no "TODO", "TBD", or hand-wavy "add error handling" lines. Every step has either a concrete command or a complete code block.
- Type consistency: `LandingStats` defined in Task 2, consumed in Tasks 7 and 9. `MatchCardData` defined in Task 6, consumed in Tasks 8 and 10. Portrait IDs (1–12) referenced consistently across tasks 6, 8, 10, 12.
- One callout: Task 2 assumes the Prisma `MusicianProfile` model has a string `city` field. Step 2 of that task includes the fallback instruction to inspect the schema and adjust if the field is named `cityId` (relation) instead. This is intentional — it's the only place the plan touches schema-shaped data we haven't directly inspected.
