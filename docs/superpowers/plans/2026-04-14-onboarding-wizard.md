# Onboarding Wizard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Uvesti jednokratan, obavezan 4-koračni onboarding wizard posle registracije, sa parcijalnim čuvanjem i middleware enforcement-om.

**Architecture:** Jedna ruta `/onboarding` sa server component-om koji čita profil i prosleđuje ga klijentskom `<Wizard>` shell-u. Wizard drži step state, renderuje 4 step komponente, validira po koraku sa per-step Zod šemama i poziva server actions (`saveOnboardingStep`, `completeOnboarding`) za parcijalni upsert. Novi flag `onboardingCompletedAt` u `MusicianProfile` + middleware enforce-uje redirect.

**Tech Stack:** Next.js 15 (App Router), Prisma + Postgres (Neon), NextAuth, Zod, React 19, shadcn/ui, Tailwind, sonner za toast-e.

**Spec:** `docs/superpowers/specs/2026-04-14-onboarding-wizard-design.md`

---

## File Structure

**Create:**
- `apps/web/prisma/migrations/XXXXXX_onboarding_completed_at/migration.sql`
- `apps/web/lib/onboarding.ts` — per-step Zod šeme + `getInitialStep()` helper
- `apps/web/actions/onboarding.ts` — `saveOnboardingStep`, `completeOnboarding`
- `apps/web/components/onboarding/progress-header.tsx` — step indicator
- `apps/web/components/onboarding/wizard.tsx` — client shell, step state
- `apps/web/components/onboarding/steps/step-about.tsx`
- `apps/web/components/onboarding/steps/step-music.tsx`
- `apps/web/components/onboarding/steps/step-collab.tsx`
- `apps/web/components/onboarding/steps/step-media.tsx`
- `apps/web/app/(app)/onboarding/page.tsx`

**Modify:**
- `apps/web/prisma/schema.prisma` (dodati `onboardingCompletedAt` u `MusicianProfile`)
- `apps/web/middleware.ts` (enforcement)
- `apps/web/app/(app)/dashboard/page.tsx` (ukloniti "Napravi profil" welcome banner)

**Tests:** Projekat nema automatski test framework. Verifikacija po task-u = `pnpm type-check` + `pnpm lint` + kratak ručni test u browseru za UI task-ove. Kompletan E2E scenario je u Task 13.

---

## Task 1: Prisma migracija — `onboardingCompletedAt`

**Files:**
- Modify: `apps/web/prisma/schema.prisma:97-120`
- Create: `apps/web/prisma/migrations/XXXXXX_onboarding_completed_at/migration.sql` (generiše Prisma)

- [ ] **Step 1: Dodaj polje u schema.prisma**

U `model MusicianProfile` (lines 97-120), posle `youtubeUrl` dodaj:

```prisma
onboardingCompletedAt DateTime? @map("onboarding_completed_at")
```

- [ ] **Step 2: Generiši migraciju**

```bash
cd apps/web && pnpm prisma migrate dev --name onboarding_completed_at
```

Expected: Prisma generiše migraciju `ALTER TABLE "musician_profile" ADD COLUMN "onboarding_completed_at" TIMESTAMP(3)` i regeneriše client.

- [ ] **Step 3: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS. (Nema drugih fajlova koji koriste ovo polje još — neće pokrivati type-check do kasnijih task-ova.)

- [ ] **Step 4: Commit**

```bash
git add apps/web/prisma/schema.prisma apps/web/prisma/migrations/
git commit -m "feat(onboarding): dodaj onboardingCompletedAt u MusicianProfile

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Zod šeme po koraku + `getInitialStep` helper

**Files:**
- Create: `apps/web/lib/onboarding.ts`

- [ ] **Step 1: Napiši lib/onboarding.ts**

```ts
import { z } from "zod";

export const BIO_MIN_CHARS = 30;

export const stepAboutSchema = z.object({
  city: z.string().min(2, "Unesite grad"),
  bio: z.string().min(BIO_MIN_CHARS, `Bio mora imati bar ${BIO_MIN_CHARS} karaktera`).max(2000),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});

export const stepMusicSchema = z.object({
  experienceLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"], {
    message: "Izaberite nivo iskustva",
  }),
  instrumentIds: z
    .array(
      z.object({
        instrumentId: z.string(),
        skillLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"]),
        isPrimary: z.boolean(),
      }),
    )
    .min(1, "Izaberite bar jedan instrument"),
  genreIds: z.array(z.string()).min(1, "Izaberite bar jedan žanr"),
});

export const stepCollabSchema = z.object({
  lookingFor: z
    .array(z.enum(["BAND", "JAM_SESSION", "STUDIO_RECORDING", "TEACHING", "GIG", "COLLABORATION"]))
    .min(1, "Izaberite bar jednu opciju"),
  availableDays: z.array(z.number().min(0).max(6)).default([]),
  equipment: z.string().max(500).optional(),
});

export const stepMediaSchema = z.object({
  phone: z.string().max(30).optional(),
  websiteUrl: z.preprocess(
    (v) => (typeof v === "string" && v.startsWith("http") ? v : undefined),
    z.string().url().optional(),
  ),
  instagramHandle: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  youtubeUrl: z.preprocess(
    (v) => (typeof v === "string" && v.startsWith("http") ? v : undefined),
    z.string().url().optional(),
  ),
});

export type StepNumber = 1 | 2 | 3 | 4;

export interface OnboardingProfileSnapshot {
  city: string | null;
  bio: string | null;
  experienceLevel: string | null;
  instrumentCount: number;
  genreCount: number;
  lookingFor: string[];
}

export function getInitialStep(snapshot: OnboardingProfileSnapshot | null): StepNumber {
  if (!snapshot) return 1;
  const { city, bio, experienceLevel, instrumentCount, genreCount, lookingFor } = snapshot;

  if (!city || !bio || bio.length < BIO_MIN_CHARS) return 1;
  if (!experienceLevel || instrumentCount === 0 || genreCount === 0) return 2;
  if (lookingFor.length === 0) return 3;
  return 4;
}
```

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/lib/onboarding.ts
git commit -m "feat(onboarding): per-step Zod šeme i getInitialStep helper

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Server actions (`saveOnboardingStep`, `completeOnboarding`)

**Files:**
- Create: `apps/web/actions/onboarding.ts`

- [ ] **Step 1: Napiši actions/onboarding.ts**

```ts
"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  stepAboutSchema,
  stepCollabSchema,
  stepMediaSchema,
  stepMusicSchema,
  type StepNumber,
} from "@/lib/onboarding";

type ActionResult = { success: true } | { error: string };

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user.id;
}

export async function saveOnboardingStep(
  step: StepNumber,
  data: unknown,
): Promise<ActionResult> {
  const userId = await requireUserId();

  try {
    if (step === 1) {
      const parsed = stepAboutSchema.safeParse(data);
      if (!parsed.success) {
        return { error: parsed.error.issues.map((i) => i.message).join(", ") };
      }
      await db.musicianProfile.upsert({
        where: { userId },
        create: {
          userId,
          ...parsed.data,
          bio: parsed.data.bio,
          experienceLevel: "BEGINNER",
          lookingFor: [],
          availableDays: [],
        },
        update: parsed.data,
      });
    } else if (step === 2) {
      const parsed = stepMusicSchema.safeParse(data);
      if (!parsed.success) {
        return { error: parsed.error.issues.map((i) => i.message).join(", ") };
      }
      const { instrumentIds, genreIds, experienceLevel } = parsed.data;
      await db.musicianProfile.update({
        where: { userId },
        data: {
          experienceLevel,
          instruments: {
            deleteMany: {},
            create: instrumentIds.map((i) => ({
              instrumentId: i.instrumentId,
              skillLevel: i.skillLevel,
              isPrimary: i.isPrimary,
            })),
          },
          genres: {
            deleteMany: {},
            create: genreIds.map((id) => ({ genreId: id })),
          },
        },
      });
    } else if (step === 3) {
      const parsed = stepCollabSchema.safeParse(data);
      if (!parsed.success) {
        return { error: parsed.error.issues.map((i) => i.message).join(", ") };
      }
      await db.musicianProfile.update({
        where: { userId },
        data: parsed.data,
      });
    } else if (step === 4) {
      const parsed = stepMediaSchema.safeParse(data);
      if (!parsed.success) {
        return { error: parsed.error.issues.map((i) => i.message).join(", ") };
      }
      await db.musicianProfile.update({
        where: { userId },
        data: parsed.data,
      });
    }

    revalidatePath("/onboarding");
    return { success: true };
  } catch (err) {
    console.error("[onboarding] saveStep error:", err);
    return { error: err instanceof Error ? err.message : "Greška pri čuvanju" };
  }
}

export async function completeOnboarding(): Promise<ActionResult> {
  const userId = await requireUserId();

  try {
    const profile = await db.musicianProfile.findUnique({
      where: { userId },
      include: { instruments: true, genres: true },
    });

    if (!profile) return { error: "Profil nije pronađen — popuni sve korake." };
    if (!profile.city || profile.bio.length < 30) {
      return { error: "Popuni korak 1 (O tebi)." };
    }
    if (!profile.experienceLevel || profile.instruments.length === 0 || profile.genres.length === 0) {
      return { error: "Popuni korak 2 (Muzika)." };
    }
    if (profile.lookingFor.length === 0) {
      return { error: "Popuni korak 3 (Saradnja)." };
    }

    await db.musicianProfile.update({
      where: { userId },
      data: { onboardingCompletedAt: new Date() },
    });

    revalidatePath("/dashboard");
    revalidatePath("/onboarding");
    return { success: true };
  } catch (err) {
    console.error("[onboarding] complete error:", err);
    return { error: err instanceof Error ? err.message : "Greška" };
  }
}
```

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/actions/onboarding.ts
git commit -m "feat(onboarding): server actions saveOnboardingStep i completeOnboarding

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Progress header komponenta

**Files:**
- Create: `apps/web/components/onboarding/progress-header.tsx`

- [ ] **Step 1: Napiši progress-header.tsx**

```tsx
"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { num: 1, label: "O tebi" },
  { num: 2, label: "Muzika" },
  { num: 3, label: "Saradnja" },
  { num: 4, label: "Mediji" },
] as const;

interface ProgressHeaderProps {
  currentStep: number;
}

export function ProgressHeader({ currentStep }: ProgressHeaderProps) {
  const percent = Math.round((currentStep / STEPS.length) * 100);

  return (
    <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b">
      <div className="mx-auto max-w-3xl px-4 py-4">
        <ol className="flex items-center justify-between gap-2">
          {STEPS.map((s) => {
            const isDone = s.num < currentStep;
            const isActive = s.num === currentStep;
            return (
              <li key={s.num} className="flex flex-1 items-center gap-2">
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold",
                    isActive && "border-primary bg-primary text-primary-foreground",
                    isDone && "border-primary bg-primary text-primary-foreground",
                    !isActive && !isDone && "border-muted-foreground/30 text-muted-foreground",
                  )}
                >
                  {isDone ? <Check className="h-4 w-4" /> : s.num}
                </div>
                <span
                  className={cn(
                    "text-sm hidden sm:inline",
                    isActive ? "font-semibold text-foreground" : "text-muted-foreground",
                  )}
                >
                  {s.label}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 h-1 w-full rounded-full bg-muted">
          <div
            className="h-1 rounded-full bg-primary transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/onboarding/progress-header.tsx
git commit -m "feat(onboarding): ProgressHeader sa step indicator-om i bar-om

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Step 1 — O tebi

**Files:**
- Create: `apps/web/components/onboarding/steps/step-about.tsx`

Komponenta je kontrolisana od strane Wizard-a: prima `defaultValues`, poziva `onNext(data)`, prikazuje greške iz `errors` prop-a.

- [ ] **Step 1: Napiši step-about.tsx**

```tsx
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BIO_MIN_CHARS } from "@/lib/onboarding";

export interface StepAboutData {
  city: string;
  bio: string;
}

interface Props {
  defaultValues: Partial<StepAboutData>;
  userName: string;
  errors?: Partial<Record<keyof StepAboutData, string>>;
  onChange: (data: StepAboutData) => void;
}

export function StepAbout({ defaultValues, userName, errors, onChange }: Props) {
  const [city, setCity] = useState(defaultValues.city ?? "");
  const [bio, setBio] = useState(defaultValues.bio ?? "");

  const update = (next: Partial<StepAboutData>) => {
    const merged = { city, bio, ...next };
    setCity(merged.city);
    setBio(merged.bio);
    onChange(merged);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">O tebi</h2>
        <p className="text-muted-foreground">
          Osnovni podaci da te drugi muzičari mogu pronaći.
        </p>
      </div>

      <div className="space-y-2">
        <Label>Ime</Label>
        <Input value={userName} readOnly className="bg-muted" />
        <p className="text-xs text-muted-foreground">
          Ime iz registracije. Možeš promeniti u podešavanjima kasnije.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="city">
          Grad <span className="text-destructive">*</span>
        </Label>
        <Input
          id="city"
          value={city}
          onChange={(e) => update({ city: e.target.value })}
          placeholder="npr. Beograd"
          aria-invalid={!!errors?.city}
        />
        {errors?.city && <p className="text-sm text-destructive">{errors.city}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="bio">
          Kratak bio <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="bio"
          value={bio}
          onChange={(e) => update({ bio: e.target.value })}
          rows={5}
          placeholder="Reci nešto o sebi: muzika koju voliš, iskustvo, šta tražiš..."
          aria-invalid={!!errors?.bio}
        />
        <p className={`text-xs ${bio.length < BIO_MIN_CHARS ? "text-muted-foreground" : "text-green-600"}`}>
          {bio.length}/{BIO_MIN_CHARS} karaktera minimum
        </p>
        {errors?.bio && <p className="text-sm text-destructive">{errors.bio}</p>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/onboarding/steps/step-about.tsx
git commit -m "feat(onboarding): Step 1 — O tebi (grad, bio)

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: Step 2 — Muzika

**Files:**
- Create: `apps/web/components/onboarding/steps/step-music.tsx`

Ovaj step koristi iste UI paterne kao `musician-form.tsx` (badge multi-select za instrumente i žanrove). Kopiramo minimalno potrebnu logiku.

- [ ] **Step 1: Napiši step-music.tsx**

```tsx
"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EXP_LEVELS = [
  { value: "BEGINNER", label: "Početnik" },
  { value: "INTERMEDIATE", label: "Srednji nivo" },
  { value: "ADVANCED", label: "Napredni" },
  { value: "PROFESSIONAL", label: "Profesionalac" },
] as const;

type SkillLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";

export interface MusicInstrumentPick {
  instrumentId: string;
  skillLevel: SkillLevel;
  isPrimary: boolean;
}

export interface StepMusicData {
  experienceLevel: SkillLevel | "";
  instrumentIds: MusicInstrumentPick[];
  genreIds: string[];
}

interface Props {
  defaultValues: Partial<StepMusicData>;
  instruments: { id: string; name: string; category: string | null }[];
  genres: { id: string; name: string }[];
  errors?: Partial<Record<keyof StepMusicData, string>>;
  onChange: (data: StepMusicData) => void;
}

export function StepMusic({ defaultValues, instruments, genres, errors, onChange }: Props) {
  const [expLevel, setExpLevel] = useState<SkillLevel | "">(
    (defaultValues.experienceLevel as SkillLevel) ?? "",
  );
  const [picks, setPicks] = useState<MusicInstrumentPick[]>(
    defaultValues.instrumentIds ?? [],
  );
  const [genreIds, setGenreIds] = useState<string[]>(defaultValues.genreIds ?? []);

  const emit = (next: Partial<StepMusicData>) => {
    const merged: StepMusicData = {
      experienceLevel: expLevel,
      instrumentIds: picks,
      genreIds,
      ...next,
    };
    onChange(merged);
  };

  const toggleInstrument = (id: string) => {
    const exists = picks.find((p) => p.instrumentId === id);
    const next = exists
      ? picks.filter((p) => p.instrumentId !== id)
      : [...picks, { instrumentId: id, skillLevel: "INTERMEDIATE" as SkillLevel, isPrimary: picks.length === 0 }];
    setPicks(next);
    emit({ instrumentIds: next });
  };

  const setPrimary = (id: string) => {
    const next = picks.map((p) => ({ ...p, isPrimary: p.instrumentId === id }));
    setPicks(next);
    emit({ instrumentIds: next });
  };

  const toggleGenre = (id: string) => {
    const next = genreIds.includes(id) ? genreIds.filter((g) => g !== id) : [...genreIds, id];
    setGenreIds(next);
    emit({ genreIds: next });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Muzika</h2>
        <p className="text-muted-foreground">Šta sviraš, na kom nivou, šta slušaš.</p>
      </div>

      <div className="space-y-2">
        <Label>
          Nivo iskustva <span className="text-destructive">*</span>
        </Label>
        <Select
          value={expLevel}
          onValueChange={(v) => {
            setExpLevel(v as SkillLevel);
            emit({ experienceLevel: v as SkillLevel });
          }}
        >
          <SelectTrigger aria-invalid={!!errors?.experienceLevel}>
            <SelectValue placeholder="Izaberi nivo" />
          </SelectTrigger>
          <SelectContent>
            {EXP_LEVELS.map((l) => (
              <SelectItem key={l.value} value={l.value}>
                {l.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors?.experienceLevel && (
          <p className="text-sm text-destructive">{errors.experienceLevel}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>
          Instrumenti <span className="text-destructive">*</span>
        </Label>
        <p className="text-xs text-muted-foreground">
          Klikni da dodaš/skloniš. Klikom na ✦ postavljaš primarni instrument.
        </p>
        <div className="flex flex-wrap gap-2">
          {instruments.map((ins) => {
            const pick = picks.find((p) => p.instrumentId === ins.id);
            return (
              <Badge
                key={ins.id}
                variant={pick ? "default" : "outline"}
                className="cursor-pointer select-none"
                onClick={() => toggleInstrument(ins.id)}
              >
                {ins.name}
                {pick && (
                  <button
                    type="button"
                    className="ml-1 opacity-70 hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPrimary(ins.id);
                    }}
                    aria-label="Postavi kao primarni"
                  >
                    {pick.isPrimary ? "★" : "✦"}
                  </button>
                )}
              </Badge>
            );
          })}
        </div>
        {errors?.instrumentIds && (
          <p className="text-sm text-destructive">{errors.instrumentIds}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>
          Žanrovi <span className="text-destructive">*</span>
        </Label>
        <div className="flex flex-wrap gap-2">
          {genres.map((g) => {
            const on = genreIds.includes(g.id);
            return (
              <Badge
                key={g.id}
                variant={on ? "default" : "outline"}
                className="cursor-pointer select-none"
                onClick={() => toggleGenre(g.id)}
              >
                {g.name}
              </Badge>
            );
          })}
        </div>
        {errors?.genreIds && <p className="text-sm text-destructive">{errors.genreIds}</p>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/onboarding/steps/step-music.tsx
git commit -m "feat(onboarding): Step 2 — Muzika (nivo, instrumenti, žanrovi)

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: Step 3 — Saradnja

**Files:**
- Create: `apps/web/components/onboarding/steps/step-collab.tsx`

- [ ] **Step 1: Napiši step-collab.tsx**

```tsx
"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LookingForValue = "BAND" | "JAM_SESSION" | "STUDIO_RECORDING" | "TEACHING" | "GIG" | "COLLABORATION";

const LOOKING_FOR_OPTIONS: { value: LookingForValue; label: string }[] = [
  { value: "BAND", label: "Bend (stalan)" },
  { value: "JAM_SESSION", label: "Jam / druženje" },
  { value: "STUDIO_RECORDING", label: "Studijsko snimanje" },
  { value: "TEACHING", label: "Podučavanje" },
  { value: "GIG", label: "Pojedinačne svirke" },
  { value: "COLLABORATION", label: "Saradnja na pesmi" },
];

const DAYS = [
  { value: 1, label: "Pon" },
  { value: 2, label: "Uto" },
  { value: 3, label: "Sre" },
  { value: 4, label: "Čet" },
  { value: 5, label: "Pet" },
  { value: 6, label: "Sub" },
  { value: 0, label: "Ned" },
];

export interface StepCollabData {
  lookingFor: LookingForValue[];
  availableDays: number[];
  equipment: string;
}

interface Props {
  defaultValues: Partial<StepCollabData>;
  errors?: Partial<Record<keyof StepCollabData, string>>;
  onChange: (data: StepCollabData) => void;
}

export function StepCollab({ defaultValues, errors, onChange }: Props) {
  const [lookingFor, setLookingFor] = useState<LookingForValue[]>(
    defaultValues.lookingFor ?? [],
  );
  const [availableDays, setAvailableDays] = useState<number[]>(defaultValues.availableDays ?? []);
  const [equipment, setEquipment] = useState(defaultValues.equipment ?? "");

  const emit = (next: Partial<StepCollabData>) => {
    const merged: StepCollabData = {
      lookingFor,
      availableDays,
      equipment,
      ...next,
    };
    onChange(merged);
  };

  const toggleLF = (v: LookingForValue) => {
    const next = lookingFor.includes(v) ? lookingFor.filter((x) => x !== v) : [...lookingFor, v];
    setLookingFor(next);
    emit({ lookingFor: next });
  };

  const toggleDay = (d: number) => {
    const next = availableDays.includes(d) ? availableDays.filter((x) => x !== d) : [...availableDays, d];
    setAvailableDays(next);
    emit({ availableDays: next });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Saradnja</h2>
        <p className="text-muted-foreground">Šta tražiš i kada si dostupan.</p>
      </div>

      <div className="space-y-2">
        <Label>
          Tražim <span className="text-destructive">*</span>
        </Label>
        <div className="flex flex-wrap gap-2">
          {LOOKING_FOR_OPTIONS.map((o) => {
            const on = lookingFor.includes(o.value);
            return (
              <Badge
                key={o.value}
                variant={on ? "default" : "outline"}
                className="cursor-pointer select-none"
                onClick={() => toggleLF(o.value)}
              >
                {o.label}
              </Badge>
            );
          })}
        </div>
        {errors?.lookingFor && <p className="text-sm text-destructive">{errors.lookingFor}</p>}
      </div>

      <div className="space-y-2">
        <Label>Dostupni dani</Label>
        <p className="text-xs text-muted-foreground">Opciono — pomaže drugima da te lakše pronađu.</p>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => {
            const on = availableDays.includes(d.value);
            return (
              <Badge
                key={d.value}
                variant={on ? "default" : "outline"}
                className="cursor-pointer select-none"
                onClick={() => toggleDay(d.value)}
              >
                {d.label}
              </Badge>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="equipment">Oprema</Label>
        <p className="text-xs text-muted-foreground">Opciono. Npr. "Fender Strat, Boss katana 100W".</p>
        <Input
          id="equipment"
          value={equipment}
          onChange={(e) => {
            setEquipment(e.target.value);
            emit({ equipment: e.target.value });
          }}
          placeholder="Šta imaš od opreme"
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/onboarding/steps/step-collab.tsx
git commit -m "feat(onboarding): Step 3 — Saradnja (tražim, dostupnost, oprema)

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: Step 4 — Mediji i linkovi

**Files:**
- Create: `apps/web/components/onboarding/steps/step-media.tsx`

Korak 4 ima samo linkove + napomenu da se mediji (video/slike) mogu dodati kasnije na `/profil/izmeni`. Razlog: `MediaShowcaseEditor` ima sopstvene server action pozive i upload flow; ne radimo integraciju u wizard sad da ne bismo duplirali logiku. Link na profil je dovoljan.

- [ ] **Step 1: Napiši step-media.tsx**

```tsx
"use client";

import Link from "next/link";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface StepMediaData {
  phone: string;
  websiteUrl: string;
  instagramHandle: string;
  youtubeUrl: string;
}

interface Props {
  defaultValues: Partial<StepMediaData>;
  errors?: Partial<Record<keyof StepMediaData, string>>;
  onChange: (data: StepMediaData) => void;
}

export function StepMedia({ defaultValues, errors, onChange }: Props) {
  const [phone, setPhone] = useState(defaultValues.phone ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(defaultValues.websiteUrl ?? "");
  const [instagramHandle, setInstagramHandle] = useState(defaultValues.instagramHandle ?? "");
  const [youtubeUrl, setYoutubeUrl] = useState(defaultValues.youtubeUrl ?? "");

  const emit = (next: Partial<StepMediaData>) => {
    const merged: StepMediaData = {
      phone,
      websiteUrl,
      instagramHandle,
      youtubeUrl,
      ...next,
    };
    onChange(merged);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Mediji i linkovi</h2>
        <p className="text-muted-foreground">
          Sve opciono — možeš preskočiti i popuniti kasnije.
        </p>
      </div>

      <div className="rounded-lg border bg-muted/40 p-4 text-sm">
        Video i slike možeš da dodaš posle na stranici{" "}
        <Link href="/profil/izmeni" className="underline">
          Izmeni profil
        </Link>
        .
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">Telefon</Label>
        <Input
          id="phone"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            emit({ phone: e.target.value });
          }}
          placeholder="+381 60 123 4567"
          aria-invalid={!!errors?.phone}
        />
        {errors?.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="instagram">Instagram</Label>
        <Input
          id="instagram"
          value={instagramHandle}
          onChange={(e) => {
            setInstagramHandle(e.target.value);
            emit({ instagramHandle: e.target.value });
          }}
          placeholder="@nadimak"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="youtube">YouTube URL</Label>
        <Input
          id="youtube"
          value={youtubeUrl}
          onChange={(e) => {
            setYoutubeUrl(e.target.value);
            emit({ youtubeUrl: e.target.value });
          }}
          placeholder="https://youtube.com/@kanal"
          aria-invalid={!!errors?.youtubeUrl}
        />
        {errors?.youtubeUrl && <p className="text-sm text-destructive">{errors.youtubeUrl}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          value={websiteUrl}
          onChange={(e) => {
            setWebsiteUrl(e.target.value);
            emit({ websiteUrl: e.target.value });
          }}
          placeholder="https://..."
          aria-invalid={!!errors?.websiteUrl}
        />
        {errors?.websiteUrl && <p className="text-sm text-destructive">{errors.websiteUrl}</p>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/onboarding/steps/step-media.tsx
git commit -m "feat(onboarding): Step 4 — Mediji i linkovi (sve opciono)

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 9: Wizard shell

**Files:**
- Create: `apps/web/components/onboarding/wizard.tsx`

Wizard drži step state, sakuplja per-step podatke, validira na klik "Napred" per-step Zod šemom, poziva `saveOnboardingStep`, pokreće `completeOnboarding` na kraju.

- [ ] **Step 1: Napiši wizard.tsx**

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { completeOnboarding, saveOnboardingStep } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { ProgressHeader } from "@/components/onboarding/progress-header";
import { StepAbout, type StepAboutData } from "@/components/onboarding/steps/step-about";
import { StepCollab, type StepCollabData } from "@/components/onboarding/steps/step-collab";
import { StepMedia, type StepMediaData } from "@/components/onboarding/steps/step-media";
import { StepMusic, type StepMusicData } from "@/components/onboarding/steps/step-music";
import {
  stepAboutSchema,
  stepCollabSchema,
  stepMediaSchema,
  stepMusicSchema,
  type StepNumber,
} from "@/lib/onboarding";

export interface WizardInitialData {
  about: Partial<StepAboutData>;
  music: Partial<StepMusicData>;
  collab: Partial<StepCollabData>;
  media: Partial<StepMediaData>;
}

interface Props {
  initialStep: StepNumber;
  initialData: WizardInitialData;
  userName: string;
  instruments: { id: string; name: string; category: string | null }[];
  genres: { id: string; name: string }[];
}

type ErrorMap = Record<string, string>;

function zodErrorsToMap(err: z.ZodError): ErrorMap {
  const out: ErrorMap = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function Wizard({ initialStep, initialData, userName, instruments, genres }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<StepNumber>(initialStep);
  const [about, setAbout] = useState<StepAboutData>({
    city: initialData.about.city ?? "",
    bio: initialData.about.bio ?? "",
  });
  const [music, setMusic] = useState<StepMusicData>({
    experienceLevel: initialData.music.experienceLevel ?? "",
    instrumentIds: initialData.music.instrumentIds ?? [],
    genreIds: initialData.music.genreIds ?? [],
  });
  const [collab, setCollab] = useState<StepCollabData>({
    lookingFor: initialData.collab.lookingFor ?? [],
    availableDays: initialData.collab.availableDays ?? [],
    equipment: initialData.collab.equipment ?? "",
  });
  const [media, setMedia] = useState<StepMediaData>({
    phone: initialData.media.phone ?? "",
    websiteUrl: initialData.media.websiteUrl ?? "",
    instagramHandle: initialData.media.instagramHandle ?? "",
    youtubeUrl: initialData.media.youtubeUrl ?? "",
  });
  const [errors, setErrors] = useState<ErrorMap>({});
  const [isPending, startTransition] = useTransition();

  const handleNext = () => {
    setErrors({});

    if (step === 1) {
      const res = stepAboutSchema.safeParse(about);
      if (!res.success) {
        const map = zodErrorsToMap(res.error);
        setErrors(map);
        toast.error("Popuni obavezna polja", {
          description: Object.values(map).join(", "),
        });
        return;
      }
      startTransition(async () => {
        const r = await saveOnboardingStep(1, res.data);
        if ("error" in r) {
          toast.error(r.error);
          return;
        }
        setStep(2);
      });
    } else if (step === 2) {
      const res = stepMusicSchema.safeParse(music);
      if (!res.success) {
        const map = zodErrorsToMap(res.error);
        setErrors(map);
        toast.error("Popuni obavezna polja", {
          description: Object.values(map).join(", "),
        });
        return;
      }
      startTransition(async () => {
        const r = await saveOnboardingStep(2, res.data);
        if ("error" in r) {
          toast.error(r.error);
          return;
        }
        setStep(3);
      });
    } else if (step === 3) {
      const res = stepCollabSchema.safeParse(collab);
      if (!res.success) {
        const map = zodErrorsToMap(res.error);
        setErrors(map);
        toast.error("Popuni obavezna polja", {
          description: Object.values(map).join(", "),
        });
        return;
      }
      startTransition(async () => {
        const r = await saveOnboardingStep(3, res.data);
        if ("error" in r) {
          toast.error(r.error);
          return;
        }
        setStep(4);
      });
    } else {
      handleFinish();
    }
  };

  const handleFinish = (skip = false) => {
    startTransition(async () => {
      if (!skip) {
        const res = stepMediaSchema.safeParse(media);
        if (!res.success) {
          const map = zodErrorsToMap(res.error);
          setErrors(map);
          toast.error("Proveri linkove", {
            description: Object.values(map).join(", "),
          });
          return;
        }
        const saved = await saveOnboardingStep(4, res.data);
        if ("error" in saved) {
          toast.error(saved.error);
          return;
        }
      }
      const done = await completeOnboarding();
      if ("error" in done) {
        toast.error(done.error);
        return;
      }
      toast.success("Profil je spreman!");
      router.push("/dashboard");
    });
  };

  const handleBack = () => {
    setErrors({});
    if (step > 1) setStep((step - 1) as StepNumber);
  };

  return (
    <div className="min-h-screen">
      <ProgressHeader currentStep={step} />
      <div className="mx-auto max-w-3xl px-4 py-8">
        {step === 1 && (
          <StepAbout
            defaultValues={about}
            userName={userName}
            errors={errors as Partial<Record<keyof StepAboutData, string>>}
            onChange={setAbout}
          />
        )}
        {step === 2 && (
          <StepMusic
            defaultValues={music}
            instruments={instruments}
            genres={genres}
            errors={errors as Partial<Record<keyof StepMusicData, string>>}
            onChange={setMusic}
          />
        )}
        {step === 3 && (
          <StepCollab
            defaultValues={collab}
            errors={errors as Partial<Record<keyof StepCollabData, string>>}
            onChange={setCollab}
          />
        )}
        {step === 4 && (
          <StepMedia
            defaultValues={media}
            errors={errors as Partial<Record<keyof StepMediaData, string>>}
            onChange={setMedia}
          />
        )}

        <div className="mt-8 flex items-center justify-between gap-4">
          <Button variant="ghost" onClick={handleBack} disabled={step === 1 || isPending}>
            Nazad
          </Button>
          {step < 4 ? (
            <Button onClick={handleNext} disabled={isPending}>
              Napred
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => handleFinish(true)} disabled={isPending}>
                Preskoči sve
              </Button>
              <Button onClick={() => handleFinish(false)} disabled={isPending}>
                Završi
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/components/onboarding/wizard.tsx
git commit -m "feat(onboarding): Wizard shell sa step state-om i validacijom

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 10: Page route `/onboarding`

**Files:**
- Create: `apps/web/app/(app)/onboarding/page.tsx`

- [ ] **Step 1: Napiši page.tsx**

```tsx
import { redirect } from "next/navigation";
import { getGenres, getInstruments } from "@/actions/profile";
import { Wizard, type WizardInitialData } from "@/components/onboarding/wizard";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getInitialStep } from "@/lib/onboarding";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/prijava?callbackUrl=/onboarding");

  const [user, instruments, genres] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      include: {
        musicianProfile: {
          include: {
            instruments: true,
            genres: true,
          },
        },
      },
    }),
    getInstruments(),
    getGenres(),
  ]);

  if (!user) redirect("/prijava");

  if (user.musicianProfile?.onboardingCompletedAt) {
    redirect("/dashboard");
  }

  const p = user.musicianProfile;

  const initialStep = getInitialStep(
    p
      ? {
          city: p.city,
          bio: p.bio,
          experienceLevel: p.experienceLevel,
          instrumentCount: p.instruments.length,
          genreCount: p.genres.length,
          lookingFor: p.lookingFor,
        }
      : null,
  );

  const initialData: WizardInitialData = {
    about: {
      city: p?.city ?? "",
      bio: p?.bio ?? "",
    },
    music: {
      experienceLevel: p?.experienceLevel ?? "",
      instrumentIds: p?.instruments.map((i) => ({
        instrumentId: i.instrumentId,
        skillLevel: i.skillLevel,
        isPrimary: i.isPrimary,
      })) ?? [],
      genreIds: p?.genres.map((g) => g.genreId) ?? [],
    },
    collab: {
      lookingFor: (p?.lookingFor ?? []) as StepCollabLookingFor,
      availableDays: p?.availableDays ?? [],
      equipment: p?.equipment ?? "",
    },
    media: {
      phone: p?.phone ?? "",
      websiteUrl: p?.websiteUrl ?? "",
      instagramHandle: p?.instagramHandle ?? "",
      youtubeUrl: p?.youtubeUrl ?? "",
    },
  };

  return (
    <Wizard
      initialStep={initialStep}
      initialData={initialData}
      userName={user.name}
      instruments={instruments}
      genres={genres}
    />
  );
}

type StepCollabLookingFor = ("BAND" | "JAM_SESSION" | "STUDIO_RECORDING" | "TEACHING" | "GIG" | "COLLABORATION")[];
```

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS. Ako type-check tuži na `lookingFor` cast — zameni `as StepCollabLookingFor` sa eksplicitnim mapom:

```ts
lookingFor: (p?.lookingFor ?? []).map((v) => v) as StepCollabLookingFor,
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/app/\(app\)/onboarding/page.tsx
git commit -m "feat(onboarding): ruta /onboarding sa server load i initial step computation

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 11: Middleware enforcement

**Files:**
- Modify: `apps/web/middleware.ts`

- [ ] **Step 1: Izmeni middleware.ts**

Trenutni sadržaj (posle prethodnog fix-a za verify email rute):

```ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const publicRoutes = ["/", "/prijava", "/registracija", "/o-platformi", "/za-skole"];

const publicRoutePrefixes = [
  "/verifikuj-email/",
  "/proveri-email",
  "/zaboravljena-lozinka",
  "/nova-lozinka/",
  "/potvrdi-novi-email/",
];

export default auth((req) => {
  const { pathname } = req.nextUrl;

  if (publicRoutes.some((route) => pathname === route)) {
    return NextResponse.next();
  }

  if (publicRoutePrefixes.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/skola/")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon") || pathname.includes(".")) {
    return NextResponse.next();
  }

  if (!req.auth) {
    const url = req.nextUrl.clone();
    url.pathname = "/prijava";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

Dodaj onboarding enforcement **posle auth provere**. Jedini novi delovi su: (a) dozvoli `/onboarding` da prođe bez dodatnih provera kad je user ulogovan, (b) posle auth provere, ako user nije završio onboarding i nije na `/onboarding` ili `/api/*`, redirektuj na `/onboarding`.

Novi sadržaj:

```ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const publicRoutes = ["/", "/prijava", "/registracija", "/o-platformi", "/za-skole"];

const publicRoutePrefixes = [
  "/verifikuj-email/",
  "/proveri-email",
  "/zaboravljena-lozinka",
  "/nova-lozinka/",
  "/potvrdi-novi-email/",
];

export default auth(async (req) => {
  const { pathname } = req.nextUrl;

  if (publicRoutes.some((route) => pathname === route)) {
    return NextResponse.next();
  }

  if (publicRoutePrefixes.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/skola/")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon") || pathname.includes(".")) {
    return NextResponse.next();
  }

  if (!req.auth) {
    const url = req.nextUrl.clone();
    url.pathname = "/prijava";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  // Enforce onboarding — ako ulogovan user nije završio onboarding, gurni ga na /onboarding.
  // Izuzeci: sama /onboarding ruta i /api/* (api može biti potreban za upload).
  if (!pathname.startsWith("/onboarding") && !pathname.startsWith("/api/")) {
    const userId = req.auth.user?.id;
    if (userId) {
      const profile = await db.musicianProfile.findUnique({
        where: { userId },
        select: { onboardingCompletedAt: true },
      });
      if (!profile?.onboardingCompletedAt) {
        const url = req.nextUrl.clone();
        url.pathname = "/onboarding";
        url.search = "";
        return NextResponse.redirect(url);
      }
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

**Važno:** Edge runtime NextAuth middleware obično ne podržava Prisma direktno. Projekat koristi Prisma + Neon adapter preko HTTP drajvera koji RADI u edge-u, ali svaki poziv u middleware-u dodaje latenciju svakom requestu. Za MVP prihvatljivo; ako postane bottleneck, kasnije se može premestiti u layout proveru.

- [ ] **Step 2: Type-check**

```bash
cd apps/web && pnpm type-check
```

Expected: PASS.

- [ ] **Step 3: Lint**

```bash
cd apps/web && pnpm lint
```

Expected: PASS (ili samo warning-e koji ne blokiraju).

- [ ] **Step 4: Commit**

```bash
git add apps/web/middleware.ts
git commit -m "feat(onboarding): middleware redirektuje na /onboarding dok nije završen

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 12: Ukloni "Napravi profil" welcome banner sa dashboarda

**Files:**
- Modify: `apps/web/app/(app)/dashboard/page.tsx` (ukloniti banner za "bez profila" case — ne može više dospeti tu bez profila)

- [ ] **Step 1: Pročitaj dashboard/page.tsx da nađeš welcome banner**

Pročitaj fajl, nađi `if (!musicianProfile)` ili sličan blok (oko linija 39–56 prema prethodnoj analizi) koji renderuje "Napravi profil" card. Ukloni ga jer user više ne može doći na dashboard bez završenog onboardinga.

Ako ostane referenca na `musicianProfile` koja je sad garantovano ne-null posle onboardinga, prilagodi TypeScript — npr. `assertExists(musicianProfile)` ili zameni `musicianProfile?.field` sa `musicianProfile.field` gde je smisleno. Ako logika koristi "profile ne postoji" za neke sekundarne prikaze, ostavi za follow-up, ne diraj osim banner uklanjanja.

- [ ] **Step 2: Type-check + lint**

```bash
cd apps/web && pnpm type-check && pnpm lint
```

Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add apps/web/app/\(app\)/dashboard/page.tsx
git commit -m "chore(dashboard): ukloni \"Napravi profil\" banner — nedostižan posle onboardinga

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 13: End-to-end ručni test

**Files:** N/A (verifikacija)

- [ ] **Step 1: Resetuj dev bazu testnih user-a**

```bash
cd apps/web && pnpm exec tsx --env-file=.env --env-file-if-exists=.env.local /tmp/delete-test-user.sql  # ili ponovo upotrebi skriptu iz ranijeg dela sesije
```

Ako ne postoji skripta, ručno obriši test usera preko Prisma Studio ili SQL.

- [ ] **Step 2: Pokreni dev server**

```bash
pnpm dev
```

Otvori http://localhost:3000.

- [ ] **Step 3: Ceo tok — registracija → onboarding → dashboard**

Otvori browser i kroz UI izvrši:

1. `/registracija` — novi email (npr. `nemanjacvetojevic@gmail.com` — jedini koji Resend dozvoljava u test modu)
2. Potvrdi email iz Gmail-a → link vodi na `/verifikuj-email/[token]` → "Email potvrđen"
3. Idi na `/prijava`, loguj se
4. **Očekivano: redirect na `/onboarding` (korak 1)**
5. Pokušaj ručno da odeš na `/dashboard`, `/pretraga`, `/poruke` → svaki redirektuje na `/onboarding`
6. **Korak 1:** ostavi prazno, klikni "Napred" → očekuješ crveni toast + inline greške za grad i bio
7. Unesi grad "Beograd", bio 10 karaktera → greška "min 30"
8. Unesi grad + bio ≥30 karaktera → prelaz na korak 2
9. Refresh stranice → očekuješ da wizard otvori korak 2 sa sačuvanim podacima iz 1
10. **Korak 2:** ostavi prazno, "Napred" → greške za nivo, instrumente, žanrove
11. Izaberi nivo, ≥1 instrument, ≥1 žanr → prelaz na korak 3
12. **Korak 3:** ostavi prazno, "Napred" → greška za "Tražim"
13. Izaberi "Bend", neki dan, opciono oprema → prelaz na korak 4
14. **Korak 4 — Preskoči sve:** klikni → očekuješ toast "Profil je spreman!" + redirect na `/dashboard`
15. Pokušaj `/onboarding` → redirektuje na `/dashboard`
16. Pokušaj `/profil/izmeni` → forma radi, bez step-a

- [ ] **Step 4: Drugi scenario — pun Korak 4**

1. Obriši usera i ponovi 1–13
2. **Korak 4:** unesi Instagram handle + jedan YouTube URL
3. Invalidan YouTube (bez http) → prepisan na undefined u Zod preprocess (OK); validan link → "Završi" prolazi
4. Dashboard otvara, `/profil/[userId]` prikazuje profil (linkovi — nisu u scope-u ovog specа, ali ne sme rušiti)

- [ ] **Step 5: Verifikacija baze**

```bash
cd apps/web && pnpm prisma studio
```

Otvori tabelu `musician_profile`, nađi test usera, potvrdi:
- `onboarding_completed_at IS NOT NULL`
- `city`, `bio`, `experience_level`, `looking_for` popunjeni
- Relacija `musician_instrument` ima ≥1 red
- Relacija `musician_genre` ima ≥1 red

- [ ] **Step 6: Ako sve prolazi — ništa da commit-uješ u ovom task-u**

Kraj.

---

## Self-Review

**Spec coverage check:**
- Struktura koraka ✓ Task 5-8
- Rute + enforcement ✓ Task 10, 11
- UX (progress, validacija, parcijalno čuvanje) ✓ Task 4, 9
- Izračunavanje početnog koraka ✓ Task 2 (`getInitialStep`)
- Baza + grandfather ✓ Task 1 (grandfather SQL je u spec-u za produkciju, dev je prazan)
- Komponente reciklirane iz `/profil/izmeni` ✓ Task 6 kopira badge-picker pattern, `getInstruments`/`getGenres` se koriste u Task 10
- Dashboard cleanup ✓ Task 12
- Verifikacija ✓ Task 13

**Placeholder scan:** Nema TBD/TODO/"implement later" / "add appropriate error handling".

**Type consistency:** `StepNumber`, `StepAboutData`, `StepMusicData`, `StepCollabData`, `StepMediaData`, `WizardInitialData` konzistentni kroz task-ove. `saveOnboardingStep(step, data)` signature isti u actions i wizard-u.

**Note:** Task 10 koristi `as StepCollabLookingFor` cast; ako TS prijavi problem, Step 2 napomena daje alt rešenje.
