# Sidebar + Bottom Tab Bar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Zameni top-bar navigaciju sa collapsible desktop sidebar-om i mobile bottom tab bar-om.

**Architecture:** `useSidebar` hook (localStorage persist) upravlja collapsed/expanded state-om. Desktop (≥lg) prikazuje `<Sidebar>` levo od sadržaja u flex layout-u. Mobile (<lg) prikazuje `<BottomTabBar>` fixed na dnu + `<MoreSheet>` za sekundarne stavke. Top bar postaje tanak (logo + bell). Breakpoint `lg` (1024px) kontroliše prikaz.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind v4, shadcn/ui (Sheet), lucide-react, next-auth, next-themes.

**Spec:** `docs/superpowers/specs/2026-04-16-sidebar-bottom-nav-design.md`

---

## File Structure

**Create:**
- `apps/web/hooks/use-sidebar.ts` — collapse/expand state + localStorage
- `apps/web/lib/nav-items.ts` — shared nav items config (reused by sidebar + bottom tabs)
- `apps/web/components/layout/sidebar.tsx` — desktop collapsible sidebar
- `apps/web/components/layout/bottom-tab-bar.tsx` — mobile fixed bottom tabs
- `apps/web/components/layout/more-sheet.tsx` — mobile "Više" sheet

**Modify:**
- `apps/web/components/layout/navbar.tsx` — thin top bar (no nav links, no dropdown)
- `apps/web/app/(app)/layout.tsx` — flex layout: sidebar | content
- `apps/web/app/layout.tsx` — adjust main wrapper for new layout

**Delete:**
- `apps/web/components/layout/mobile-nav.tsx` — replaced by BottomTabBar

---

## Task 1: Shared nav items config + useSidebar hook

**Files:**
- Create: `apps/web/lib/nav-items.ts`
- Create: `apps/web/hooks/use-sidebar.ts`

- [ ] **Step 1: Create nav-items.ts**

```ts
import {
  Bookmark,
  Calendar,
  LayoutDashboard,
  MessageCircle,
  Search,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: boolean; // if true, component can show unread count
}

export const primaryNavItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pretraga", label: "Pretraga", icon: Search },
  { href: "/poruke", label: "Poruke", icon: MessageCircle, badge: true },
  { href: "/dogadjaji", label: "Događaji", icon: Calendar },
  { href: "/sacuvano", label: "Sačuvano", icon: Bookmark },
  { href: "/bend", label: "Moji bendovi", icon: Users },
];

export const bottomTabItems: NavItem[] = [
  { href: "/dashboard", label: "Dash", icon: LayoutDashboard },
  { href: "/pretraga", label: "Pretraga", icon: Search },
  { href: "/poruke", label: "Poruke", icon: MessageCircle, badge: true },
  { href: "/dogadjaji", label: "Događaji", icon: Calendar },
];
```

- [ ] **Step 2: Create use-sidebar.ts**

```ts
"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "bandmatch-sidebar-collapsed";

export function useSidebar() {
  const [collapsed, setCollapsed] = useState(true); // default collapsed

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      setCollapsed(stored === "true");
    }
  }, []);

  const toggle = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  return { collapsed, toggle };
}
```

- [ ] **Step 3: Type-check + commit**

```bash
cd apps/web && pnpm type-check
git add apps/web/lib/nav-items.ts apps/web/hooks/use-sidebar.ts
git commit -m "feat(nav): shared nav items config + useSidebar hook (localStorage)"
```

---

## Task 2: Desktop Sidebar component

**Files:**
- Create: `apps/web/components/layout/sidebar.tsx`

- [ ] **Step 1: Create sidebar.tsx**

```tsx
"use client";

import {
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  User,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useSidebar } from "@/hooks/use-sidebar";
import { primaryNavItems } from "@/lib/nav-items";
import { cn } from "@/lib/utils";

const secondaryItems = [
  { href: "__profile__", label: "Moj profil", icon: User },
  { href: "/podesavanja", label: "Podešavanja", icon: Settings },
];

export function Sidebar() {
  const { collapsed, toggle } = useSidebar();
  const pathname = usePathname();
  const { data: session } = useSession();

  function resolveHref(href: string) {
    if (href === "__profile__" && session?.user?.id) {
      return `/profil/${session.user.id}`;
    }
    return href;
  }

  function isActive(href: string) {
    const resolved = resolveHref(href);
    return pathname === resolved || pathname.startsWith(resolved + "/");
  }

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col fixed top-0 left-0 h-screen border-r border-border bg-card/50 backdrop-blur-sm z-40 transition-[width] duration-300 ease-in-out",
        collapsed ? "w-16" : "w-60",
      )}
    >
      {/* Logo */}
      <div className="flex items-center h-14 px-4 border-b border-border shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2 overflow-hidden">
          <svg viewBox="0 0 28 28" className="h-7 w-7 shrink-0" fill="none">
            <rect width="28" height="28" rx="7" fill="url(#sidebar-logo)" />
            <path
              d="M9 20V13l5-3.5 5 3.5v7"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="15" r="2.5" stroke="white" strokeWidth="1.8" />
            <defs>
              <linearGradient id="sidebar-logo" x1="0" y1="0" x2="28" y2="28">
                <stop stopColor="#9d44cc" />
                <stop offset="1" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
          </svg>
          {!collapsed && <span className="text-lg font-bold whitespace-nowrap">BandMatch</span>}
        </Link>
      </div>

      {/* Primary nav */}
      <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
        {primaryNavItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
              isActive(item.href)
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
            )}
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        ))}

        <div className="my-3 border-t border-border" />

        {secondaryItems.map((item) => {
          const href = resolveHref(item.href);
          return (
            <Link
              key={item.href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t border-border px-2 py-3 space-y-1">
        <div className={cn("flex items-center px-3 py-1", collapsed ? "justify-center" : "")}>
          <ThemeToggle />
        </div>

        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors w-full cursor-pointer"
          title={collapsed ? "Odjavi se" : undefined}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!collapsed && <span>Odjavi se</span>}
        </button>

        <button
          onClick={toggle}
          className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors w-full cursor-pointer"
          title={collapsed ? "Proširi" : "Skupi"}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-5 w-5 shrink-0" />
          ) : (
            <>
              <PanelLeftClose className="h-5 w-5 shrink-0" />
              <span>Skupi</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Type-check + commit**

```bash
cd apps/web && pnpm type-check
git add apps/web/components/layout/sidebar.tsx
git commit -m "feat(nav): desktop collapsible Sidebar component"
```

---

## Task 3: Mobile BottomTabBar + MoreSheet

**Files:**
- Create: `apps/web/components/layout/bottom-tab-bar.tsx`
- Create: `apps/web/components/layout/more-sheet.tsx`

- [ ] **Step 1: Create more-sheet.tsx**

```tsx
"use client";

import {
  Bookmark,
  LogOut,
  Menu,
  Settings,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const moreItems = [
  { href: "__profile__", label: "Moj profil", icon: User },
  { href: "/bend", label: "Moji bendovi", icon: Users },
  { href: "/sacuvano", label: "Sačuvano", icon: Bookmark },
  { href: "/podesavanja", label: "Podešavanja", icon: Settings },
];

export function MoreSheet() {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();

  function resolveHref(href: string) {
    if (href === "__profile__" && session?.user?.id) return `/profil/${session.user.id}`;
    return href;
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="flex flex-col items-center justify-center gap-0.5 text-muted-foreground cursor-pointer">
          <Menu className="h-5 w-5" />
          <span className="text-[10px]">Više</span>
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl pb-[env(safe-area-inset-bottom)]">
        <SheetTitle className="sr-only">Više opcija</SheetTitle>
        <nav className="space-y-1 py-2">
          {moreItems.map((item) => (
            <Link
              key={item.href}
              href={resolveHref(item.href)}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-md text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-border pt-3 pb-1 flex items-center justify-between px-3">
          <ThemeToggle />
          <button
            onClick={() => {
              setOpen(false);
              signOut({ callbackUrl: "/" });
            }}
            className="flex items-center gap-2 text-sm text-destructive font-medium cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Odjavi se
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
```

- [ ] **Step 2: Create bottom-tab-bar.tsx**

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreSheet } from "@/components/layout/more-sheet";
import { bottomTabItems } from "@/lib/nav-items";
import { cn } from "@/lib/utils";

export function BottomTabBar() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-border bg-card/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <nav className="flex items-center justify-around h-14">
        {bottomTabItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 py-1",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
        <div className="flex-1 flex justify-center">
          <MoreSheet />
        </div>
      </nav>
    </div>
  );
}
```

- [ ] **Step 3: Type-check + commit**

```bash
cd apps/web && pnpm type-check
git add apps/web/components/layout/more-sheet.tsx apps/web/components/layout/bottom-tab-bar.tsx
git commit -m "feat(nav): mobile BottomTabBar + MoreSheet components"
```

---

## Task 4: Simplify Navbar to thin top bar

**Files:**
- Modify: `apps/web/components/layout/navbar.tsx`

- [ ] **Step 1: Rewrite navbar.tsx — thin top bar**

Novo sadržaj:

```tsx
"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "./notification-bell";

export function Navbar() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-xl">
      <div className="flex h-14 items-center px-4">
        {/* Logo — visible on mobile, hidden on desktop (sidebar has logo) */}
        <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
          <svg viewBox="0 0 28 28" className="h-7 w-7" fill="none">
            <rect width="28" height="28" rx="7" fill="url(#topbar-logo)" />
            <path
              d="M9 20V13l5-3.5 5 3.5v7"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="15" r="2.5" stroke="white" strokeWidth="1.8" />
            <defs>
              <linearGradient id="topbar-logo" x1="0" y1="0" x2="28" y2="28">
                <stop stopColor="#9d44cc" />
                <stop offset="1" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
          </svg>
          <span className="text-lg font-bold">BandMatch</span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          {session ? (
            <>
              <NotificationBell />
              <Link href={`/profil/${session.user.id}`} className="hidden lg:block">
                <UserAvatar
                  name={session.user.name}
                  image={session.user.image}
                  className="h-8 w-8"
                />
              </Link>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/prijava">Prijava</Link>
              </Button>
              <Button asChild>
                <Link href="/registracija">Registracija</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 2: Type-check + commit**

```bash
cd apps/web && pnpm type-check
git add apps/web/components/layout/navbar.tsx
git commit -m "refactor(nav): Navbar → thin top bar (no nav links, no dropdown)"
```

---

## Task 5: Update layouts — sidebar + bottom bar integration

**Files:**
- Modify: `apps/web/app/(app)/layout.tsx`
- Modify: `apps/web/app/layout.tsx`

- [ ] **Step 1: Update app/(app)/layout.tsx**

```tsx
import { redirect } from "next/navigation";
import { BottomTabBar } from "@/components/layout/bottom-tab-bar";
import { Sidebar } from "@/components/layout/sidebar";
import { auth } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  return (
    <>
      <Sidebar />
      <div className="lg:pl-16 min-h-screen transition-[padding] duration-300">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-20 lg:pb-6">
          {children}
        </div>
      </div>
      <BottomTabBar />
    </>
  );
}
```

Napomena: `lg:pl-16` je padding za collapsed sidebar (64px). Kad je sidebar expanded (240px), sadržaj se pomera jer sidebar je `fixed` sa `w-60`. Alternativno, koristimo CSS var + JS, ali za MVP fiksni padding za collapsed state je dovoljan — expanded sidebar overlays sadržaj (sa backdrop) ili gura sadržaj. Za jednostavnost: sidebar je fixed, content ima fiksni pl-16 na lg, expanded sidebar preklapa.

- [ ] **Step 2: Update app/layout.tsx — remove Navbar from global, add it inside (app)**

Zapravo, Navbar treba da ostane globalan (prikazuje se i na auth stranicama za logo + login/register dugmad). Ali na `(app)` stranicama, top bar se prikazuje samo na mobile (lg:hidden) jer desktop ima sidebar logo.

Zadrži Navbar u root layout. Umesto toga, modifikuj layout da sidebar + top bar koegzistiraju:

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Navbar } from "@/components/layout/navbar";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "BandMatch — Pronađi muzičare, napravi bend",
  description:
    "Platforma za povezivanje muzičara u Srbiji. Pronađi bend, vokalistu, instrumentalistu ili jam session u tvom gradu.",
  keywords: ["muzičari", "bend", "Srbija", "vokalist", "gitarista", "bubnjar"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sr" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <Navbar />
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
```

Uklonjena `min-h-[calc(100vh-3.5rem)]` jer layout sad koristi `min-h-screen` u `(app)/layout.tsx`.

- [ ] **Step 3: Type-check + commit**

```bash
cd apps/web && pnpm type-check
git add "apps/web/app/(app)/layout.tsx" apps/web/app/layout.tsx
git commit -m "feat(nav): layout integriše Sidebar + BottomTabBar"
```

---

## Task 6: Delete MobileNav + cleanup

**Files:**
- Delete: `apps/web/components/layout/mobile-nav.tsx`
- Verify: no remaining imports

- [ ] **Step 1: Delete mobile-nav.tsx**

```bash
rm apps/web/components/layout/mobile-nav.tsx
```

- [ ] **Step 2: Remove import from navbar.tsx**

Navbar.tsx iz Task 4 ne importuje MobileNav više — verifikuj:

```bash
grep -r "mobile-nav\|MobileNav" apps/web/components/ apps/web/app/
```

Očekivano: nema rezultata (osim možda git history).

- [ ] **Step 3: Type-check + commit**

```bash
cd apps/web && pnpm type-check
git add -A apps/web/components/layout/mobile-nav.tsx
git commit -m "chore(nav): obriši MobileNav — zamenjen sa BottomTabBar"
```

---

## Task 7: Visual polish + responsive verification

**Files:**
- Possible tweaks to sidebar.tsx, bottom-tab-bar.tsx, layout.tsx

- [ ] **Step 1: Ručna verifikacija u browseru**

1. Desktop (≥1024px):
   - Sidebar vidljiv (collapsed po default-u, ikone vidljive)
   - Klik "Proširi" → sidebar se animira na 240px sa labelima
   - Klik "Skupi" → nazad na 64px
   - Refresh → collapse state sačuvan (localStorage)
   - Aktivna ruta vizuelno označena (bg-primary/10)
   - Theme toggle u sidebar-u radi
   - "Odjavi se" radi
   - Top bar: samo notification bell + avatar (desno)

2. Mobile (<1024px):
   - Bottom tab bar vidljiv (fixed, 5 tabs)
   - Klik na tab → navigacija + active state
   - "Više" tab → sheet se otvara odozdo
   - Sheet stavke vode na prave rute
   - Theme toggle i "Odjavi se" u sheet-u rade
   - Top bar: logo + notification bell (no nav links)
   - Safe area na iPhone-u (pb-env)

3. Resize:
   - Desktop → mobile: sidebar nestane, bottom bar se pojavi
   - Mobile → desktop: bottom bar nestane, sidebar se pojavi

- [ ] **Step 2: Ako sve radi — ništa do commit-a. Ako treba tweaks — prilagodi i commit-uj.**

---

## Self-Review

**Spec coverage:**
- Desktop sidebar ✓ (Task 2)
- Collapsed/expanded ✓ (useSidebar hook, Task 1)
- Mobile bottom tabs ✓ (Task 3)
- "Više" sheet ✓ (Task 3)
- Thin top bar ✓ (Task 4)
- Layout integration ✓ (Task 5)
- Delete old MobileNav ✓ (Task 6)
- localStorage persist ✓ (Task 1)
- Active route highlight ✓ (Task 2)
- Theme toggle in sidebar + sheet ✓ (Tasks 2, 3)
- Signout in sidebar + sheet ✓ (Tasks 2, 3)
- Notification bell in top bar ✓ (Task 4)
- Safe area for iPhone ✓ (Task 3)
- Verification ✓ (Task 7)

**Placeholder scan:** No TBD/TODO found.

**Type consistency:** `NavItem` interface defined in Task 1, used in Tasks 2-3. `useSidebar` hook defined in Task 1, used in Task 2. `primaryNavItems` and `bottomTabItems` exported from Task 1, imported in Tasks 2-3.
