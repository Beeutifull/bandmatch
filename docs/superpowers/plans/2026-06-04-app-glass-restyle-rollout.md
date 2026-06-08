# App „glass" restyle rollout

**Pokrenuto:** 4. jun 2026. · **Status:** ZAVRŠEN (8. jun 2026.) — sve app strane + admin prešle na glass, verifikovano u light i dark.

Cilj: preneti landing „jezik" (glass kartice, suptilna grid+glow pozadina, gradijent akcenti) na ceo app — stranicu po stranicu, da app deluje živo kao landing. Radi se **scoped, jedna po jedna strana**, uz potvrdu izgleda pre prelaska na sledeću.

## ✅ Urađeno
- **`/dashboard`** ([`page.tsx`](../../../apps/web/app/(app)/dashboard/page.tsx)) — full-bleed grid+glow pozadina, glass kartice (događaji/bendovi/poslovi), gradijent na imenu.
- **`MusicianCard`** ([`musician-card.tsx`](../../../apps/web/components/profile/musician-card.tsx)) — dodat `variant="glass"` (pali se samo sa dashboard-a; pretraga koristi default). Pill hijerarhija + theme-aware.

## Stil recept (BandMatch „glass")
- **Pozadina strane:** full-bleed grid tekstura (linije `rgba(130,130,160,0.09)`, ~44px, top-anchored, fade nadole) + ambient glow (lime `rgba(136,203,16,0.10)` + violet `rgba(195,111,239,0.12)` radial gore). Negativni inset da pokrije padding layout-a; **`isolate`** na kontejneru (inače `-z-10` „pobegne" iza pozadine).
- **Glass kartica:** `bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border` + hover `hover:border-[#88cb10]/50 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-14px_rgba(136,203,16,0.3)]`.
- **Naslovi:** ključna reč u gradijentu `bg-gradient-to-r from-[#88cb10] to-[#c36fef] bg-clip-text text-transparent`, `font-black`.
- **Pilovi:** akcenat (primary/violet) za glavni; neutralno `bg-foreground/[0.06] border border-border text-foreground/75` za tagove; `text-muted-foreground` za sekundarno.
- **Akcenti:** lime `#88cb10` (akcija/glow), violet `#c36fef` (sekundarno).

## ⚠️ KRITIČNO — theme-aware!
App ima **light i dark** temu (landing je samo dark). **Nikad ne hardkoduj `white/...` ni tamne vrednosti** — koristi tokene: `foreground`, `card`, `border`, `muted-foreground`, `primary`, `secondary`. `foreground/[0.08]` = belo u dark (glass lift), crno u light (suptilna siva kartica). Grid linije = neutralno sivo (radi na obe). **Uvek proveri OBE teme** pre commita.

## Šablon za deljene komponente
Ako komponenta koristi na više strana (npr. `MusicianCard` → dashboard + pretraga), dodaj `variant?: "default" | "glass"` i pali glass samo tamo gde želiš — da ne pokvariš druge upotrebe.

## ✅ Završene strane
- [x] `/pretraga` — MusicianCard/BandCard glass + grid/glow (FilterBar = definisani panel `bg-card/80`).
- [x] `/dogadjaji` (+ `/novi`, `/[id]`) — glass event kartice sa zadržanim tip-borderom.
- [x] `/poruke` (+ `/poruke/[id]`) — backdrop + definisani-glass paneli (chat traži čitljivost).
- [x] `/bend` (+ `/novi`, `/[id]`, `/[id]/upravljanje`, `/pozivnice`) — glass kartice/paneli; forme (BandForm) ostaju definisane.
- [x] `/profil/[id]` (+ `match-card`, `profile-tabs`) — glass hero + top-level paneli; ugnježdene stavke definisane; popravljeni hardkodovani `white/...`.
- [x] `/profil/izmeni` — backdrop; MusicianForm sekcije ostaju definisane (forma).
- [x] `/sacuvano` — glass kartice.
- [x] `/podesavanja` — backdrop; Card sekcije ostaju definisane (forme).
- [x] `(admin)/admin` (+ `/korisnici`, `/prijave`, `/audit`) — `GlassBackdrop` na nivou admin layout-a (`<main relative isolate>`) + glass stat-kartice; tabele/liste definisane.

**Princip surface-a:** sadržajne kartice → pun glass; kontrole/forme → definisani panel (`bg-card/80 backdrop-blur-xl` ili plain `bg-card`) radi jasnoće.

## Reusable
`GlassBackdrop` ([`glass-backdrop.tsx`](../../../apps/web/components/shared/glass-backdrop.tsx)) — grid+glow pozadina sa negativnim insetom; ide kao prvi child u `relative isolate` kontejner. Za centrirane (`max-w-*`) strane: `relative isolate` spolja (full-bleed backdrop) + uži sadržaj unutra.

## Razmotriti kasnije (van app shell-a)
- [ ] `/onboarding` (wizard), auth strane (`prijava`/`registracija`/…), `/skola/[slug]` (javna)
