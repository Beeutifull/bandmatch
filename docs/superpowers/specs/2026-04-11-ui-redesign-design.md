# BandMatch UI Redesign — Design Spec

## Goal

Redesign the entire BandMatch UI from generic black/white shadcn defaults to a distinctive, professional design inspired by SuperVoice school branding. Support light and dark themes with system preference as default.

## Color Palette (SuperVoice-inspired)

### Primary — Purple
- 50: #f3e8ff (light tint)
- 400: #c36fef (hover, secondary)
- 500: #9d44cc (primary — SuperVoice brand)
- 600: #7c3aed (pressed, darker)
- 900: #2d1b4e (dark backgrounds)

### Accent — Lime Green
- 50: #ecfdf5 (light tint)
- 500: #88cb10 (CTA buttons, success, online status)
- 600: #65a30d (hover)

### Highlight — Gold
- 50: #fef3c7 (light tint)
- 500: #e7c021 (verification badges, premium, highlights)
- 600: #d97706 (hover)

### Genre Colors (for badge variety)
- Pop: green (#059669)
- Rock: red (#dc2626)
- Jazz: blue (#2563eb)
- Metal: slate (#475569)
- Funk: orange (#ea580c)
- R&B: purple (#7c3aed)
- Folk: amber (#d97706)
- Electronic: cyan (#0891b2)

### Light Theme Surfaces
- Background: #faf8fc (subtle warm purple tint)
- Card: #ffffff
- Border: #ede9f0 (purple-tinted gray)
- Text primary: #1a1523
- Text secondary: #6b5b7b
- Muted: #f3e8ff

### Dark Theme Surfaces
- Background: #0c0a10
- Card: #161222
- Border: #2a2238
- Text primary: #f5f0fa
- Text secondary: #8b7b9b
- Muted: rgba(157,68,204,0.15)

## Typography
- Font: Inter (latin + latin-ext for Serbian characters)
- Can be swapped later without code changes (single CSS variable)
- Weights: 400 (body), 500 (labels), 600 (nav), 700 (headings), 800-900 (hero titles)

## Theme System
- Default: system preference (prefers-color-scheme)
- Toggle: button in navbar to switch
- Persistence: localStorage
- Implementation: CSS custom properties in globals.css, dark class on html element

## Design Principles
1. Purple-tinted surfaces (not pure gray) — even in dark mode
2. Gradient avatars and card headers for visual variety
3. Match percentage bars with color-coded gradients
4. Lime green for all CTA/action buttons
5. Gold for verification and premium badges
6. Genre-specific colors for badge variety
7. Rounded corners (12-16px for cards, 8-10px for buttons/inputs)
8. Subtle backdrop-blur on navbar
9. Hover states with purple border glow and slight lift (translateY -2px)
10. Real photography via Unsplash for hero/backgrounds in landing page

## Pages to Redesign

### 1. Globals (CSS variables + theme toggle)
- Replace all shadcn CSS variables in globals.css
- Add dark theme variables
- Add theme toggle component
- Update Providers with ThemeProvider

### 2. Navbar
- Glassmorphic background (backdrop-blur)
- Logo with gradient icon
- Active link indicator (purple color)
- Notification bell with red count badge
- Avatar with gradient background
- Theme toggle button (sun/moon)

### 3. Landing Page (app/page.tsx)
- Dark hero section with gradient background, floating profile cards
- Stats bar (musicians, bands, collaborations)
- 3-step "how it works" with colored icons
- Featured profiles grid with gradient headers
- SuperVoice partner card (dark)
- CTA section
- Footer
- Unsplash photos for hero background

### 4. Auth Pages (prijava + registracija)
- Centered card with subtle purple border
- Gradient divider between OAuth and credentials
- Musician/Band toggle with pill style
- Purple-tinted input focus states

### 5. Dashboard
- Welcome with emoji
- Stats cards with colored values (purple/green/gold)
- Recommendation cards with gradient covers and match %
- "New in your city" section
- Profile completeness hint card

### 6. Search + Cards
- Search input with purple focus ring
- Genre filter chips (pill style, active = purple fill)
- Filter dropdowns with purple accent
- Musician cards: gradient avatar, instrument badge, genre tags, match bar
- Band cards: "Traži" urgency badges, member count
- Heart/save button

### 7. Profile Page
- Gradient header (based on genre or random)
- Large avatar overlapping header
- Instrument badges with star for primary
- Genre tags with colors
- Audio player with purple seek bar
- Review stars in gold
- Report/save buttons

### 8. Chat UI
- Sidebar with conversation list, unread dots (green)
- Active conversation highlighted with purple border
- Sent messages: purple background
- Received messages: muted dark/light
- Online indicator (green dot)
- Send button: purple

### 9. Events
- Event cards with type-colored top border
- Date formatting prominent
- RSVP buttons with active state colors
- Attendee avatars row

### 10. School/Verification Pages
- Partner branding prominent
- Verification badge in gold
- Student grid with profile links

## What NOT to change
- Functionality — no new features, only visual changes
- Data flow — same server actions, same Prisma queries
- Component structure — keep same file organization
- Routing — same URLs
