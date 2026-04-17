# Sidebar + Bottom Tab Bar — Design

**Datum:** 2026-04-16
**Status:** Odobreno (brainstorming u konverzaciji)

## Context

Trenutna navigacija je top-bar only: logo + 4 nav linka (Desktop) + avatar dropdown (6 stavki) + mobile sheet drawer. Nedostaci:
- Brz pristup zahteva 2 klika (avatar → stavka)
- Badge za poruke vidljiv samo u main nav-u
- Mobile drawer (sheet) nije optimalan za brzu navigaciju
- Nema collapsible sidebar za desktop — standardni pattern (Spotify/Discord/Twitter)

## Ciljevi

1. Desktop: collapsible sidebar sa svim nav stavkama + akcijama
2. Mobile: fixed bottom tab bar (5 tabs) sa "Više" sheet-om
3. Top bar postaje tanak (logo + notifikacije) — nav se seli u sidebar/bottom
4. Smooth animacija expand/collapse sidebar-a
5. Aktivna ruta vizuelno označena

## Desktop Sidebar (≥1024px = `lg` breakpoint)

### Struktura

```
┌─────────────────────────────────────────────────┐
│ Thin top bar: [Logo BandMatch]      [🔔] [Av]  │
├──────────┬──────────────────────────────────────┤
│ Sidebar  │  Content (scrollable)                │
│ (fixed)  │                                      │
│          │                                      │
│ Primary: │                                      │
│ 🏠 Dash  │                                      │
│ 🔍 Pretra│                                      │
│ 💬 Poruke│  (badge count)                       │
│ 📅 Događ │                                      │
│ 🔖 Sačuv │                                      │
│ 🎸 Bendov│                                      │
│          │                                      │
│ Sekundar:│                                      │
│ 👤 Profil│                                      │
│ ⚙️ Podeš │                                      │
│          │                                      │
│ Dno:     │                                      │
│ [🌙 tema]│                                      │
│ [→ Odjav]│                                      │
│ [◀ Colap]│                                      │
└──────────┴──────────────────────────────────────┘
```

### Collapsed vs Expanded

| Stanje | Širina | Sadržaj | Trigger |
|--------|--------|---------|---------|
| Expanded | 240px | Ikone + labeli | Klik na `▶` ili sidebar toggle |
| Collapsed | 64px | Samo ikone (tooltip na hover) | Klik na `◀` ili sidebar toggle |

- State se čuva u `localStorage` (persistira refresh)
- Animacija: `transition-[width] duration-300 ease-in-out`
- Content area se prilagođava (flex-1, ne fiksna širina)

### Nav Items

**Primary (gore):**
1. Dashboard — `LayoutDashboard` — `/dashboard`
2. Pretraga — `Search` — `/pretraga`
3. Poruke — `MessageCircle` — `/poruke` (+ unread badge)
4. Događaji — `Calendar` — `/dogadjaji`
5. Sačuvano — `Bookmark` — `/sacuvano`
6. Moji bendovi — `Users` — `/bend`

**Secondary (separator, pa niže):**
7. Moj profil — `User` — `/profil/{userId}`
8. Podešavanja — `Settings` — `/podesavanja`

**Bottom (mt-auto, na dnu sidebar-a):**
9. Theme toggle — switch (postojeći ThemeToggle)
10. Odjavi se — `LogOut` — signOut()
11. Collapse toggle — `PanelLeftClose` / `PanelLeftOpen`

### Aktivna ruta

- Aktivni link: `bg-primary/10 text-primary font-semibold border-l-2 border-primary`
- Hover: `bg-muted/50`
- Collapsed: ikona dobija `text-primary` umesto label highlight-a

## Mobile Bottom Tab Bar (<1024px = `< lg`)

### Struktura

```
┌──────────────────────────┐
│ [Logo]              [🔔] │  ← Thin top bar (no nav links)
│                          │
│  Content (scrollable)    │
│  (full width)            │
│                          │
├──────────────────────────┤
│ 🏠   🔍   💬   📅   ⋯  │  ← Fixed bottom, h-16, safe-area
│Dash Pretr Poru Dogadj Više│
└──────────────────────────┘
```

### Tab Items (5 max)

1. Dashboard — `LayoutDashboard`
2. Pretraga — `Search`
3. Poruke — `MessageCircle` (badge)
4. Događaji — `Calendar`
5. Više — `Menu` → otvara bottom sheet

### "Više" Sheet sadržaj

Kad user klikne "Više" tab, otvara se sheet (slide up) sa:
- Moj profil
- Moji bendovi
- Sačuvano
- Podešavanja
- Theme toggle
- Odjavi se

### Stilizacija

- Fixed bottom: `fixed bottom-0 left-0 right-0 z-40`
- Safe area: `pb-[env(safe-area-inset-bottom)]` (iPhone notch)
- Background: `bg-card/95 backdrop-blur border-t border-border`
- Active tab: `text-primary` (ostali `text-muted-foreground`)
- Badge: mali crveni krug sa brojem na Poruke ikoni

## Top Bar (obe platforme)

### Desktop (kad sidebar postoji)

Top bar se simplifikuje:
- **Levo:** Logo "BandMatch" (link na `/dashboard`)
- **Desno:** NotificationBell + UserAvatar (mali, 32px, link na profil)
- **Nema:** nav linkova, dropdown menija, mobile hamburger
- Visina: `h-14`, sticky top

### Mobile

- **Levo:** Logo
- **Desno:** NotificationBell
- **Nema:** nav linkova, hamburger, avatar (sve u bottom tabs / "Više")

## Fajlovi

### Novi

- `components/layout/sidebar.tsx` — collapsible sidebar (client)
- `components/layout/bottom-tab-bar.tsx` — mobile fixed tabs (client)
- `components/layout/more-sheet.tsx` — "Više" sheet za mobile (client)
- `hooks/use-sidebar.ts` — state (expanded/collapsed) + localStorage persist

### Izmene

- `app/(app)/layout.tsx` — novi flex layout: sidebar | content (desktop), content + bottom bar (mobile)
- `app/layout.tsx` — conditional rendering: top bar simplifikovan
- `components/layout/navbar.tsx` — ukloni nav links i dropdown, zadrži logo + bell + avatar
- `components/layout/mobile-nav.tsx` — zameni sheet drawer sa bottom-tab-bar

### Briše se

- Stari `MobileNav` sheet component (zamenjen sa BottomTabBar + MoreSheet)

## Non-Goals

- Nested sub-nav u sidebar-u (npr. profil → izmeni, podešavanja → sigurnost)
- Resizable sidebar (drag handle) — samo toggle collapsed/expanded
- Sidebar na auth stranicama (login, register) — samo na `(app)` rutama
- Keyboard shortcut za collapse (Ctrl+B) — later

## Verifikacija

1. Desktop: sidebar prikazan, collapse/expand radi, linkovi vode na prave rute
2. Mobile: bottom tab bar fiksiran, "Više" otvara sheet, sheet linkovi rade
3. Responsive: resize browser od mobile → desktop i nazad — smooth prelaz
4. Poruke badge vidljiv u sidebar-u I u bottom tab-u
5. Theme toggle radi i u sidebar-u i u "Više" sheet-u
6. localStorage čuva collapse state između refresh-ova
7. Aktivna ruta vizuelno označena u obe navigacije
