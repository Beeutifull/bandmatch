# BandMatch UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. **Use the `/frontend-design` skill** for all page-level redesigns (Tasks 3-10).

**Goal:** Transform BandMatch from generic black/white shadcn defaults to a distinctive, professional design with SuperVoice-inspired purple/lime/gold palette, light+dark themes, and polished UI.

**Architecture:** CSS custom properties for theming, next-themes for system preference detection, visual-only changes to existing components (no functionality changes). Each task produces a visually complete page that works in both themes.

**Tech Stack:** Next.js 15, Tailwind CSS 4, shadcn/ui (customized colors), next-themes, Inter font.

**Design spec:** `docs/superpowers/specs/2026-04-11-ui-redesign-design.md`

---

## Task 1: Theme System — CSS Variables + ThemeProvider

**Files:**
- Modify: `apps/web/app/globals.css`
- Modify: `apps/web/components/providers.tsx`
- Modify: `apps/web/app/layout.tsx`
- Create: `apps/web/components/layout/theme-toggle.tsx`

This is the foundation — every subsequent task depends on these colors being in place.

- [ ] **Step 1: Install next-themes**

```bash
cd ~/bandmatch/apps/web
pnpm add next-themes
```

- [ ] **Step 2: Replace globals.css with new color palette**

Replace ALL CSS custom properties in `apps/web/globals.css`. Keep the Tailwind import and `@custom-variant` line, replace everything from `:root` onward.

**Light theme values (SuperVoice-inspired):**
```
--background: #faf8fc         (warm purple-tinted white)
--foreground: #1a1523         (deep purple-black)
--card: #ffffff
--card-foreground: #1a1523
--popover: #ffffff
--popover-foreground: #1a1523
--primary: #9d44cc            (SuperVoice purple)
--primary-foreground: #ffffff
--secondary: #f3e8ff          (light purple tint)
--secondary-foreground: #7c3aed
--muted: #f3e8ff
--muted-foreground: #6b5b7b   (purple-tinted gray)
--accent: #88cb10             (lime green)
--accent-foreground: #0c0a10
--destructive: #dc2626
--destructive-foreground: #ffffff
--border: #ede9f0             (purple-tinted border)
--input: #ede9f0
--ring: #9d44cc
```

**Dark theme values:**
```
--background: #0c0a10
--foreground: #f5f0fa
--card: #161222
--card-foreground: #f5f0fa
--popover: #161222
--popover-foreground: #f5f0fa
--primary: #c36fef            (lighter purple for dark)
--primary-foreground: #0c0a10
--secondary: rgba(157,68,204,0.15)
--secondary-foreground: #c36fef
--muted: #1a1428
--muted-foreground: #8b7b9b
--accent: #88cb10
--accent-foreground: #0c0a10
--destructive: #f87171
--destructive-foreground: #0c0a10
--border: #2a2238
--input: #2a2238
--ring: #9d44cc
```

Also add custom utility colors outside of shadcn variables for genre badges, match scores, etc:
```css
:root {
  --color-genre-pop: #059669;
  --color-genre-rock: #dc2626;
  --color-genre-jazz: #2563eb;
  --color-genre-metal: #475569;
  --color-genre-funk: #ea580c;
  --color-genre-rnb: #7c3aed;
  --color-genre-folk: #d97706;
  --color-genre-electronic: #0891b2;
  --color-gold: #e7c021;
  --color-lime: #88cb10;
}
```

Convert all hex values to oklch() format to match the existing pattern, OR switch all existing oklch to hex. Be consistent. Since the spec uses hex, convert the oklch values to hex throughout.

- [ ] **Step 3: Update providers.tsx with ThemeProvider**

```tsx
"use client";

import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <SessionProvider>
        {children}
        <Toaster />
      </SessionProvider>
    </ThemeProvider>
  );
}
```

- [ ] **Step 4: Update root layout.tsx**

Remove `suppressHydrationWarning` from `<body>`, add it to `<html>` instead (required by next-themes):

```tsx
<html lang="sr" suppressHydrationWarning>
  <body className={inter.className}>
```

- [ ] **Step 5: Create theme toggle component**

Create `apps/web/components/layout/theme-toggle.tsx`:

```tsx
"use client";

import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return <Button variant="ghost" size="icon" className="h-9 w-9" />;

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-9 w-9"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
```

- [ ] **Step 6: Verify both themes work**

Start dev server, toggle between light/dark. All existing components should pick up new colors automatically through CSS variables.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: add theme system with SuperVoice color palette"
```

---

## Task 2: Navbar Redesign

**Files:**
- Modify: `apps/web/components/layout/navbar.tsx`
- Modify: `apps/web/components/layout/mobile-nav.tsx`

- [ ] **Step 1: Redesign navbar**

The navbar needs:
- Glassmorphic background: `bg-background/85 backdrop-blur-xl`
- Logo: gradient purple icon (SVG) + bold "BandMatch" text
- Active link: primary color + font-weight-600
- ThemeToggle button added to nav-right area
- NotificationBell already exists — keep it
- Avatar with gradient purple background as fallback
- Purple-tinted border-bottom
- On mobile: hamburger menu stays but with updated colors

Read the existing navbar.tsx and mobile-nav.tsx first, then update styling. Add ThemeToggle import and render it in the nav-right section between NotificationBell and Avatar dropdown.

- [ ] **Step 2: Verify in both themes**

Check navbar looks good in light and dark mode.

- [ ] **Step 3: Commit**

```bash
git commit -m "feat: redesign navbar with glassmorphic style and theme toggle"
```

---

## Task 3: Landing Page

**Files:**
- Modify: `apps/web/app/page.tsx` (complete rewrite — currently default Next.js template)
- Create: `apps/web/app/(marketing)/layout.tsx` (optional, for footer)

> **Use `/frontend-design` skill for this task.**

The landing page is the first impression. It needs:

1. **Dark hero section** with gradient background (#1a1523 → #2d1b4e → #4a1d7a), floating profile cards (glassmorphic), animated live-activity badge, headline "Pronađi muzičare. Napravi bend. Zasviraj.", lime green CTA button, subtle radial gradient orbs
2. **Stats bar** on white/card background — muzičara, bendova, saradnji (pull counts from DB)
3. **"Kako funkcioniše"** — 3 steps with colored icon backgrounds (purple, green, gold)
4. **Featured profiles** — 4 profile cards with gradient headers, genre badges, match % bars
5. **SuperVoice partner** — dark card with school info and gold verification badge
6. **CTA section** — "Spreman da nađeš svoj bend?" + lime button
7. **Footer** — links, copyright

Use Unsplash images for hero background. The hero should be full-width, dark regardless of theme. Rest of the page follows the active theme.

The landing page should query the DB for real counts (User, MusicianProfile, BandProfile counts) and display them in the stats section.

- [ ] **Step 1: Create landing page with all sections**
- [ ] **Step 2: Verify in both themes, verify responsive on mobile**
- [ ] **Step 3: Commit**

```bash
git commit -m "feat: add redesigned landing page with hero and featured profiles"
```

---

## Task 4: Auth Pages Redesign

**Files:**
- Modify: `apps/web/app/(auth)/layout.tsx`
- Modify: `apps/web/app/(auth)/prijava/page.tsx`
- Modify: `apps/web/app/(auth)/registracija/page.tsx`

> **Use `/frontend-design` skill for this task.**

Auth pages need:
- Card with subtle purple border/shadow: `border-primary/20 shadow-lg shadow-primary/5`
- OAuth buttons with proper brand colors (Google red/blue, Facebook blue) or outlined with icons
- Divider styled with gradient line, not plain Separator
- Muzičar/Bend toggle: pill-style buttons with purple active state
- Input focus state: purple ring `focus:ring-primary/30`
- "Registruj se" CTA in lime green (accent color)
- Background: subtle gradient or pattern behind the card
- Password requirements text in muted-foreground

Read existing files first. Keep all functionality identical — only change visual styling.

- [ ] **Step 1: Update auth layout with background styling**
- [ ] **Step 2: Redesign prijava page**
- [ ] **Step 3: Redesign registracija page**
- [ ] **Step 4: Verify both themes, verify form submission still works**
- [ ] **Step 5: Commit**

```bash
git commit -m "feat: redesign auth pages with purple accent styling"
```

---

## Task 5: Dashboard Redesign

**Files:**
- Modify: `apps/web/app/(app)/dashboard/page.tsx`

> **Use `/frontend-design` skill for this task.**

Dashboard needs:
- Welcome heading with emoji: "Dobrodošao, {name}! 👋"
- Subtitle with activity summary: "Imaš X novih match-ova i Y nepročitanih poruka"
- Stats cards: 4 columns with colored stat values (purple for recommendations, green for messages, gold for profile views)
- Small "+N novih" change indicators in green
- Recommendation cards: gradient cover area (use instrument emoji as placeholder for images), match % badge in top-right corner, avatar with gradient fallback, genre tags with colors, SuperVoice verification tag in gold
- "Novo u tvom gradu" section with simpler profile cards
- Profile completeness hint: dashed border card with "Dopuni profil" link
- "Vidi sve →" link in section headers linking to /pretraga

Read existing dashboard (298 lines). Keep all data fetching logic (matching algorithm, unread count, etc). Only change the JSX rendering and Tailwind classes.

- [ ] **Step 1: Redesign dashboard page**
- [ ] **Step 2: Verify both themes, verify data still loads**
- [ ] **Step 3: Commit**

```bash
git commit -m "feat: redesign dashboard with stats cards and match recommendations"
```

---

## Task 6: Search Page + Cards Redesign

**Files:**
- Modify: `apps/web/components/search/filter-bar.tsx`
- Modify: `apps/web/components/search/results-grid.tsx`
- Modify: `apps/web/components/search/search-tabs.tsx`
- Modify: `apps/web/components/profile/musician-card.tsx`
- Modify: `apps/web/components/profile/band-card.tsx`
- Modify: `apps/web/app/(app)/pretraga/page.tsx`

> **Use `/frontend-design` skill for this task.**

Search page needs:
- Search input: larger, with purple focus ring and shadow
- Filter dropdowns: purple accent on open state
- Genre chips: pill-style, `genre-chip` active state = purple filled, inactive = bordered
- Musician cards: gradient avatar square (not circle) with rounded corners, instrument badge prominent, genre tags with genre-specific colors, match % bar at bottom with colored gradient fill, heart/save button
- Band cards: "Traži: [instrument]" with urgency-based coloring (HIGH=destructive, NORMAL=secondary), member count badge
- Results grid: hover effect with purple border glow and slight lift
- Tabs: purple underline for active tab
- Pagination: styled buttons

Read all existing files first. Keep all functionality (URL param filtering, search actions, pagination logic). Only change visual rendering.

- [ ] **Step 1: Redesign filter-bar with genre chips and styled inputs**
- [ ] **Step 2: Redesign musician-card and band-card**
- [ ] **Step 3: Redesign results-grid and search-tabs**
- [ ] **Step 4: Update pretraga page if needed**
- [ ] **Step 5: Verify filters work, pagination works, both themes**
- [ ] **Step 6: Commit**

```bash
git commit -m "feat: redesign search page with genre chips and styled cards"
```

---

## Task 7: Profile Page Redesign

**Files:**
- Modify: `apps/web/app/(app)/profil/[id]/page.tsx`
- Modify: `apps/web/components/profile/audio-player.tsx`
- Modify: `apps/web/components/profile/save-button.tsx`
- Modify: `apps/web/components/profile/review-form.tsx`
- Modify: `apps/web/components/profile/report-button.tsx`

> **Use `/frontend-design` skill for this task.**

Profile page needs:
- Gradient header banner (100-120px height, gradient based on primary genre color or random purple gradient)
- Large avatar (80px) overlapping the header, with white border
- Name + verification badge (gold ✓) + city
- Instrument badges with outline style, star icon for primary
- Genre tags with genre-specific colors
- Bio card with "O meni" / "O bendu" heading
- Audio player: purple seek bar (slider track), play button with purple hover
- "Tražimo" section for bands: instrument needs with urgency-colored badges
- Reviews section: gold star rating, reviewer avatar and name
- Review form: clickable gold stars, purple submit button
- Save button: heart icon, red when filled
- Report button: flag icon in muted color, opens purple-accented dialog
- "Pošalji poruku" CTA: lime green button

Read existing file (145 lines). Keep all data fetching and server action calls. Only change JSX and classes.

- [ ] **Step 1: Redesign profile page with gradient header**
- [ ] **Step 2: Style audio player, review form, report button**
- [ ] **Step 3: Verify both themes, verify save/review/report still work**
- [ ] **Step 4: Commit**

```bash
git commit -m "feat: redesign profile page with gradient header and styled components"
```

---

## Task 8: Chat UI Redesign

**Files:**
- Modify: `apps/web/app/(app)/poruke/page.tsx`
- Modify: `apps/web/app/(app)/poruke/[id]/page.tsx`
- Modify: `apps/web/components/messaging/conversation-list.tsx`
- Modify: `apps/web/components/messaging/chat-window.tsx`
- Modify: `apps/web/components/messaging/message-bubble.tsx`

> **Use `/frontend-design` skill for this task.**

Chat UI needs:
- Conversation sidebar: dark card background, active item has left purple border, unread indicator as green dot, avatar with gradient fallback
- Chat header: other user's name + online indicator (green dot + "Online" text)
- Sent messages: purple background (#9d44cc), white text, rounded with sharp bottom-right corner
- Received messages: muted background, rounded with sharp bottom-left corner
- Timestamps: subtle, small
- Input area: styled input with purple focus ring, purple send button with arrow icon
- Empty state: "Započni konverzaciju!" centered text
- Overall layout: full height (calc 100vh minus navbar), sidebar + main split

Read existing files. Keep Pusher real-time logic, message sending, auto-scroll — only change visual styling.

- [ ] **Step 1: Redesign conversation list sidebar**
- [ ] **Step 2: Redesign message bubbles and chat window**
- [ ] **Step 3: Redesign messages page layout**
- [ ] **Step 4: Verify both themes, verify real-time messaging still works**
- [ ] **Step 5: Commit**

```bash
git commit -m "feat: redesign chat UI with purple message bubbles"
```

---

## Task 9: Events Pages Redesign

**Files:**
- Modify: `apps/web/app/(app)/dogadjaji/page.tsx`
- Modify: `apps/web/app/(app)/dogadjaji/[id]/page.tsx`
- Modify: `apps/web/app/(app)/dogadjaji/[id]/rsvp-buttons.tsx`
- Modify: `apps/web/app/(app)/dogadjaji/[id]/delete-button.tsx`
- Modify: `apps/web/app/(app)/dogadjaji/novi/page.tsx`

> **Use `/frontend-design` skill for this task.**

Events pages need:
- Event cards: colored left border based on event type (JAM_SESSION=lime, GIG=purple, REHEARSAL=blue, AUDITION=gold, WORKSHOP=orange)
- Type badge with matching color
- Date/time prominent display
- RSVP buttons: three-state with colored active state (GOING=lime, INTERESTED=gold, NOT_GOING=muted)
- Attendee avatar row
- Create event form: styled inputs with purple focus, lime submit button
- Event detail page: large header card with type-colored accent, location info, creator link

Read existing files. Keep all CRUD actions and RSVP logic. Only change visual styling.

- [ ] **Step 1: Redesign events list page with type-colored cards**
- [ ] **Step 2: Redesign event detail page with RSVP buttons**
- [ ] **Step 3: Style create event form**
- [ ] **Step 4: Verify both themes, verify RSVP and create still work**
- [ ] **Step 5: Commit**

```bash
git commit -m "feat: redesign events pages with type-colored accents"
```

---

## Task 10: Remaining Pages Redesign

**Files:**
- Modify: `apps/web/app/(app)/sacuvano/page.tsx`
- Modify: `apps/web/app/skola/[slug]/page.tsx`
- Modify: `apps/web/components/profile/verification-form.tsx`
- Modify: `apps/web/app/(app)/profil/izmeni/page.tsx`
- Modify: `apps/web/components/profile/musician-form.tsx` (styling only)
- Modify: `apps/web/components/profile/band-form.tsx` (styling only)

> **Use `/frontend-design` skill for this task.**

Remaining pages:

**Sačuvano (saved profiles):**
- Grid of profile cards (reuse same card style from search)
- Empty state: illustration/icon + "Nemaš sačuvanih profila" text + link to search

**Škola/SuperVoice page:**
- School name prominent with city
- Description in a well-styled card
- Student grid: small profile cards with avatar + name + genres
- Verification CTA: gold-accented card with code input dialog
- Verified badge: gold background

**Profile forms (musician + band):**
- Step indicator: progress bar with purple fill instead of just "Korak X od 6"
- Card styling with subtle purple border
- Genre badges: interactive with genre-specific colors when selected
- Selected instruments list: styled chips with remove button
- CTA buttons: "Dalje" in primary purple, "Sačuvaj" in lime green
- Input focus states: purple ring

Keep all form logic, validation, server actions. Only change Tailwind classes and add visual polish.

- [ ] **Step 1: Redesign sacuvano page**
- [ ] **Step 2: Redesign school/supervoice page**
- [ ] **Step 3: Style profile forms (both musician and band)**
- [ ] **Step 4: Verify all functionality still works in both themes**
- [ ] **Step 5: Commit**

```bash
git commit -m "feat: redesign saved, school, and profile form pages"
```

---

## Post-Redesign Checklist

After all tasks are done:
- [ ] Run `npx tsc --noEmit` — zero type errors
- [ ] Test every page in light and dark themes
- [ ] Test on mobile viewport (responsive)
- [ ] Verify all interactive flows still work (register, create profile, search, message, RSVP, review, report, save, verify)
- [ ] Push to GitHub
- [ ] Take screenshots of key pages for comparison
