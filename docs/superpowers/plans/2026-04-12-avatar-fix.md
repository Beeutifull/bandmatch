# Avatar Bug Fix — Shared UserAvatar Komponenta

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Napraviti shared `<UserAvatar>` komponentu koja ispravno prikazuje `user.image` kad postoji (trenutno prazan string tera fallback) i zameniti sve 10 kopija gradient+initial patern-a.

**Architecture:** Nova komponenta u `components/shared/user-avatar.tsx` wrapuje postojeći shadcn `Avatar` + `AvatarImage` + `AvatarFallback`. Ključ: `<AvatarImage>` se renderuje SAMO ako je `image` neprazan string (ne `src=""`). Fallback koristi deterministički gradient po hash-u imena — konzistentno svuda. Gradient paleta preuzeta iz `musician-card.tsx` (purple/pink/cyan/emerald/amber).

**Tech Stack:** React 19, Next.js 15, Radix Avatar (shadcn/ui), Tailwind CSS 4, TypeScript.

**Non-goals:** Band avatari ostaju kao što su — Band model nema `image` polje, to je posebna feature. Ovaj plan cilja samo user avatare.

---

## File Structure

**Create:**
- `apps/web/lib/utils/avatar.ts` — `getInitial(name)`, `getGradientClass(name)`, `AVATAR_GRADIENTS`
- `apps/web/components/shared/user-avatar.tsx` — React komponenta

**Modify (10 call sites):**
- `apps/web/components/layout/navbar.tsx:14, 66-75`
- `apps/web/components/profile/musician-card.tsx:1-172` (ukloniti lokalni `AVATAR_GRADIENTS` + `getGradient`, zameniti avatar div)
- `apps/web/components/messaging/conversation-list.tsx:31, 46-50`
- `apps/web/components/band/member-list.tsx:79-84` (uklanja import `Avatar/AvatarFallback/AvatarImage`)
- `apps/web/app/(app)/profil/[id]/page.tsx:6, 49-54`
- `apps/web/app/(app)/sacuvano/page.tsx:2, 38-43`
- `apps/web/app/(app)/bend/[id]/page.tsx:5, 172-177`
- `apps/web/app/skola/[slug]/page.tsx:4, 59-64`
- `apps/web/app/(app)/dogadjaji/[id]/page.tsx:156-158`
- `apps/web/app/(app)/bend/pozivnice/page.tsx:3, 60-65`

---

## Task 1: Shared avatar utilities

**Files:**
- Create: `apps/web/lib/utils/avatar.ts`

- [ ] **Step 1: Napraviti util fajl**

Napisati `apps/web/lib/utils/avatar.ts`:

```ts
export const AVATAR_GRADIENTS = [
  "from-purple-500 to-indigo-600",
  "from-pink-500 to-rose-600",
  "from-cyan-500 to-blue-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
] as const;

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getGradientClass(name: string): string {
  if (!name) return AVATAR_GRADIENTS[0];
  return AVATAR_GRADIENTS[hashString(name) % AVATAR_GRADIENTS.length];
}

export function getInitial(name: string | null | undefined): string {
  if (!name) return "?";
  return name.trim().charAt(0).toUpperCase();
}
```

**Why hash umesto `charCodeAt(0) % len`:** postojeći kod u `musician-card.tsx` koristi `charCodeAt(0)` — imena koja počinju istim slovom dobijaju isti gradient. Hash daje bolji distribution.

- [ ] **Step 2: Type-check**

```bash
cd ~/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS (nema grešaka vezanih za novi fajl).

---

## Task 2: UserAvatar komponenta

**Files:**
- Create: `apps/web/components/shared/user-avatar.tsx`

- [ ] **Step 1: Napisati komponentu**

Napisati `apps/web/components/shared/user-avatar.tsx`:

```tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { getGradientClass, getInitial } from "@/lib/utils/avatar";

interface UserAvatarProps {
  name: string | null | undefined;
  image?: string | null;
  className?: string;
  fallbackClassName?: string;
}

export function UserAvatar({
  name,
  image,
  className,
  fallbackClassName,
}: UserAvatarProps) {
  const displayName = name ?? "";
  return (
    <Avatar className={className}>
      {image ? <AvatarImage src={image} alt={displayName} /> : null}
      <AvatarFallback
        className={cn(
          "bg-gradient-to-br text-white font-semibold",
          getGradientClass(displayName),
          fallbackClassName,
        )}
      >
        {getInitial(name)}
      </AvatarFallback>
    </Avatar>
  );
}
```

**Key detail:** `{image ? <AvatarImage ... /> : null}` — ne prosleđuje se `src=""` ni kad je slika null. Radix onda ne pokušava da učita praznu sliku i fallback se pravilno prikazuje. Kad slika postoji, Radix prikazuje nju, a fallback samo ako se učitavanje ne uspe.

**Why `fallbackClassName` extra prop:** neki sajtovi trebaju custom radius na fallback (npr. `rounded-xl` u `sacuvano` page) — prosleđuje se kroz.

- [ ] **Step 2: Type-check**

```bash
cd ~/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

- [ ] **Step 3: Commit (checkpoint 1)**

```bash
cd ~/bandmatch && git add apps/web/lib/utils/avatar.ts apps/web/components/shared/user-avatar.tsx
git commit -m "feat(avatar): dodaj shared UserAvatar komponentu i util-e"
```

---

## Task 3: Navbar

**Files:**
- Modify: `apps/web/components/layout/navbar.tsx:14, 66-75`

- [ ] **Step 1: Zameniti import**

U `apps/web/components/layout/navbar.tsx`, red 14:

Od:
```tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
```

Na:
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

- [ ] **Step 2: Zameniti avatar render**

U `apps/web/components/layout/navbar.tsx`, redovi 67-75:

Od:
```tsx
<DropdownMenuTrigger asChild>
  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
    <Avatar className="h-8 w-8">
      <AvatarImage src={session.user.image ?? ""} alt={session.user.name ?? ""} />
      <AvatarFallback className="bg-gradient-to-br from-primary to-primary/70">
        {session.user.name?.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  </Button>
</DropdownMenuTrigger>
```

Na:
```tsx
<DropdownMenuTrigger asChild>
  <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0">
    <UserAvatar
      name={session.user.name}
      image={session.user.image}
      className="h-8 w-8"
    />
  </Button>
</DropdownMenuTrigger>
```

**Why `p-0` added:** dugme ima default padding, sa `h-8 w-8` to ga kruni. Padding 0 da Avatar ispuni Button.

- [ ] **Step 3: Vizuelna provera**

```bash
cd ~/bandmatch/apps/web && pnpm dev
```

Otvoriti `http://localhost:3000/dashboard`. U top-right avataru:
- Ako prijavljen user ima `image` upload-ovan → **fotografija se prikazuje**
- Ako nema slike → gradient + inicijal (prvo slovo imena)

---

## Task 4: Musician card (pretraga, dashboard preporuke)

**Files:**
- Modify: `apps/web/components/profile/musician-card.tsx:1-5, 23-34, 78-89`

- [ ] **Step 1: Dodati import, ukloniti lokalne konstante**

U `apps/web/components/profile/musician-card.tsx`:

**Dodati import (red 5):**
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

**Ukloniti redove 23-34** (lokalni `AVATAR_GRADIENTS` + `getGradient` — sad u shared utilu):
```tsx
// OBRISATI CEO BLOK
const AVATAR_GRADIENTS = [ ... ];
function getGradient(name: string) { ... }
```

- [ ] **Step 2: Zameniti avatar div**

Redovi 78-89, od:
```tsx
<div className="flex items-center gap-3.5">
  <div
    className={`h-14 w-14 rounded-2xl bg-gradient-to-br ${getGradient(user.name)} flex items-center justify-center shrink-0 shadow-md`}
  >
    {user.image ? (
      <img src={user.image} alt={user.name} className="h-14 w-14 rounded-2xl object-cover" />
    ) : (
      <span className="text-xl font-bold text-white">
        {user.name.charAt(0).toUpperCase()}
      </span>
    )}
  </div>
```

Na:
```tsx
<div className="flex items-center gap-3.5">
  <UserAvatar
    name={user.name}
    image={user.image}
    className="h-14 w-14 rounded-2xl shrink-0 shadow-md"
    fallbackClassName="rounded-2xl text-xl"
  />
```

- [ ] **Step 3: Vizuelna provera**

Otvoriti `/pretraga` i `/dashboard`. Kartice muzičara:
- Korisnici sa slikom → prikazuje se slika (ne inicijal)
- Korisnici bez slike → gradient + inicijal, isti paleti kao ranije

---

## Task 5: Profil stranica (header avatar)

**Files:**
- Modify: `apps/web/app/(app)/profil/[id]/page.tsx:6, 49-54`

- [ ] **Step 1: Zameniti import**

Red 6, od:
```tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
```

Na:
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

- [ ] **Step 2: Zameniti render**

Redovi 49-54, od:
```tsx
<Avatar className="h-20 w-20 bg-card border-4 border-card rounded-full">
  <AvatarImage src={user.image ?? ""} />
  <AvatarFallback className="text-2xl bg-card">
    {user.name?.charAt(0).toUpperCase() ?? "?"}
  </AvatarFallback>
</Avatar>
```

Na:
```tsx
<UserAvatar
  name={user.name}
  image={user.image}
  className="h-20 w-20 border-4 border-card rounded-full"
  fallbackClassName="text-2xl rounded-full"
/>
```

- [ ] **Step 3: Vizuelna provera**

Otvoriti bilo koji profil. Avatar u headeru prikazuje sliku ako postoji, inače gradient+inicijal.

---

## Task 6: Sačuvani profili

**Files:**
- Modify: `apps/web/app/(app)/sacuvano/page.tsx:2, 38-43`

- [ ] **Step 1: Zameniti import**

Red 2, od:
```tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
```

Na:
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

- [ ] **Step 2: Zameniti render**

Redovi 38-43, od:
```tsx
<Avatar className="h-12 w-12 rounded-xl">
  <AvatarImage src={user.image ?? ""} className="rounded-xl" />
  <AvatarFallback className="rounded-xl bg-gradient-to-br from-primary/60 to-primary text-primary-foreground font-bold">
    {user.name.charAt(0).toUpperCase()}
  </AvatarFallback>
</Avatar>
```

Na:
```tsx
<UserAvatar
  name={user.name}
  image={user.image}
  className="h-12 w-12 rounded-xl"
  fallbackClassName="rounded-xl"
/>
```

- [ ] **Step 3: Vizuelna provera**

`/sacuvano` — svaki sačuvani profil prikazuje sliku ako postoji.

---

## Task 7: Band member lists (member-list + bend/[id])

**Files:**
- Modify: `apps/web/components/band/member-list.tsx:1-10, 79-84`
- Modify: `apps/web/app/(app)/bend/[id]/page.tsx:5, 172-177`

- [ ] **Step 1: member-list.tsx — zameniti import**

U `components/band/member-list.tsx`, pronaći liniju sa Avatar import-om i zameniti:
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

(Pre toga ukloniti `import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";`.)

- [ ] **Step 2: member-list.tsx — zameniti render**

Redovi 79-84, od:
```tsx
<Avatar className="h-10 w-10">
  <AvatarImage src={member.user.image ?? ""} />
  <AvatarFallback>
    {member.user.name?.charAt(0).toUpperCase() ?? "?"}
  </AvatarFallback>
</Avatar>
```

Na:
```tsx
<UserAvatar
  name={member.user.name}
  image={member.user.image}
  className="h-10 w-10"
/>
```

- [ ] **Step 3: bend/[id]/page.tsx — zameniti import**

U `app/(app)/bend/[id]/page.tsx`, red 5:

Od:
```tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
```

Na:
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

- [ ] **Step 4: bend/[id]/page.tsx — zameniti render**

Redovi 172-177, od:
```tsx
<Avatar className="h-10 w-10">
  <AvatarImage src={member.user.image ?? ""} />
  <AvatarFallback>
    {member.user.name?.charAt(0).toUpperCase() ?? "?"}
  </AvatarFallback>
</Avatar>
```

Na:
```tsx
<UserAvatar
  name={member.user.name}
  image={member.user.image}
  className="h-10 w-10"
/>
```

- [ ] **Step 5: Vizuelna provera**

Otvoriti neki band page (`/bend/[id]`). Članovi benda prikazuju slike/inicijale.

---

## Task 8: Conversation list (chat sidebar)

**Files:**
- Modify: `apps/web/components/messaging/conversation-list.tsx:1-10, 31, 46-50`

- [ ] **Step 1: Dodati import**

Na vrhu fajla dodati:
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

- [ ] **Step 2: Ukloniti liniju 31 (`initial` varijabla više nije potrebna)**

Od:
```tsx
const initial = otherUser.name.charAt(0).toUpperCase();
```

(Obrisati red. Ako je `otherUser` objekat sa `image` poljem, koristimo ga direktno u komponenti.)

- [ ] **Step 3: Zameniti avatar blok (redovi 46-50)**

Od:
```tsx
<div className="relative flex-shrink-0 h-10 w-10 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
  <span className="text-sm font-semibold text-primary-foreground">{initial}</span>
  {/* Unread indicator */}
  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent hidden" />
</div>
```

Na:
```tsx
<div className="relative flex-shrink-0">
  <UserAvatar
    name={otherUser.name}
    image={otherUser.image}
    className="h-10 w-10"
  />
  {/* Unread indicator */}
  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent hidden" />
</div>
```

**Verify:** `otherUser` objekat MORA imati `image` polje. Proveriti gde se `ConversationList` poziva — u `poruke/page.tsx` se select-uje konverzacija iz baze. Ako `image` nije u select-u, dodati ga.

- [ ] **Step 4: Proveriti select u getConversations actionu**

```bash
cd ~/bandmatch/apps/web && grep -rn "getConversations\|participants.*include\|participants.*select" actions/messages.ts
```

Očekivano: `user: { select: { id: true, name: true, image: true, ... } }`. Ako `image: true` nedostaje, dodati ga.

- [ ] **Step 5: Vizuelna provera**

`/poruke` — svaka konverzacija prikazuje sliku sagovornika.

---

## Task 9: School page (verifikovani studenti)

**Files:**
- Modify: `apps/web/app/skola/[slug]/page.tsx:4, 59-64`

- [ ] **Step 1: Zameniti import**

Red 4, od:
```tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
```

Na:
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

- [ ] **Step 2: Zameniti render**

Redovi 59-64, od:
```tsx
<Avatar className="h-10 w-10 rounded-xl">
  <AvatarImage src={user.image ?? ""} className="rounded-xl" />
  <AvatarFallback className="rounded-xl bg-gradient-to-br from-primary/60 to-primary text-primary-foreground font-bold text-sm">
    {user.name?.charAt(0) ?? "?"}
  </AvatarFallback>
</Avatar>
```

Na:
```tsx
<UserAvatar
  name={user.name}
  image={user.image}
  className="h-10 w-10 rounded-xl"
  fallbackClassName="rounded-xl text-sm"
/>
```

- [ ] **Step 3: Vizuelna provera**

Otvoriti `/skola/[slug]` (SuperVoice ili bilo koja škola). Verifikovani studenti prikazuju slike.

---

## Task 10: Manji avatari (događaji RSVP, band pozivnice)

**Files:**
- Modify: `apps/web/app/(app)/dogadjaji/[id]/page.tsx:156-158`
- Modify: `apps/web/app/(app)/bend/pozivnice/page.tsx:3, 60-65`

- [ ] **Step 1: dogadjaji/[id] — dodati import (ako nije već)**

Na vrhu `app/(app)/dogadjaji/[id]/page.tsx`:
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

- [ ] **Step 2: dogadjaji/[id] — zameniti render**

Redovi 156-158, od:
```tsx
<span className="h-6 w-6 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-[10px] font-bold text-white">
  {rsvp.user.name?.charAt(0)?.toUpperCase() || "?"}
</span>
```

Na:
```tsx
<UserAvatar
  name={rsvp.user.name}
  image={rsvp.user.image}
  className="h-6 w-6"
  fallbackClassName="text-[10px]"
/>
```

**Verify:** `rsvp.user` mora uključivati `image` u Prisma select-u. Proveriti `getEvent` ili gde god se fetchuju RSVP-ovi:

```bash
cd ~/bandmatch/apps/web && grep -rn "rsvps.*include\|rsvps.*select\|EventRSVP" actions/events.ts app/\(app\)/dogadjaji
```

Ako fali, dodati `user: { select: { id, name, image } }`.

- [ ] **Step 3: bend/pozivnice — zameniti import**

`app/(app)/bend/pozivnice/page.tsx`, red 3, od:
```tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
```

Na:
```tsx
import { UserAvatar } from "@/components/shared/user-avatar";
```

- [ ] **Step 4: bend/pozivnice — zameniti render**

Redovi 60-65, od:
```tsx
<Avatar className="h-6 w-6">
  <AvatarImage src={invite.invitedBy.image ?? ""} />
  <AvatarFallback className="text-xs">
    {invite.invitedBy.name?.charAt(0).toUpperCase() ?? "?"}
  </AvatarFallback>
</Avatar>
```

Na:
```tsx
<UserAvatar
  name={invite.invitedBy.name}
  image={invite.invitedBy.image}
  className="h-6 w-6"
  fallbackClassName="text-xs"
/>
```

- [ ] **Step 5: Vizuelna provera**

- `/dogadjaji/[id]` — RSVP liste prikazuju slike
- `/bend/pozivnice` — pozivnice prikazuju sliku pozivaoca

---

## Task 11: Finalna verifikacija

- [ ] **Step 1: Full type-check**

```bash
cd ~/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: 0 grešaka.

- [ ] **Step 2: Lint (ako je konfigurisan)**

```bash
cd ~/bandmatch/apps/web && pnpm lint
```

Expected: prolazi bez grešaka (upozorenja o warn/info su OK).

- [ ] **Step 3: Build check**

```bash
cd ~/bandmatch/apps/web && pnpm build
```

Expected: uspešan build. Ako padne zbog Prisma select-a (npr. `image` nedostaje u nekom query-ju), popraviti i ponoviti.

- [ ] **Step 4: Grep za preostale `user.image ?? ""` paterne**

```bash
cd ~/bandmatch/apps/web && grep -rn "image ?? \"\"" app components
```

Expected: 0 rezultata. Ako ima — propušteni sajt, vratiti se i popraviti.

- [ ] **Step 5: Manual browser test — dva user-a**

U dev bazi pripremiti 2 test naloga:
- User A: bez `user.image` (ili `null`)
- User B: sa `user.image` (neki upload-ovan URL)

Proveriti ove stranice sa oba:
1. `/dashboard` (navbar gornji desni avatar)
2. `/pretraga` (kartice)
3. `/profil/[userA.id]` i `/profil/[userB.id]` (header)
4. `/sacuvano` (nakon što si sačuvao oba)
5. `/poruke` (sidebar konverzacija sa oba)
6. `/bend/[id]` (ako su u bendu zajedno)
7. `/dogadjaji/[id]` (ako su RSVP-ovali)

Kriterijum: User A prikazuje **gradient + inicijal**, User B prikazuje **stvarnu sliku**. Gradient je konzistentan (ista boja gde god se isti user pojavi).

---

## Task 12: Commit i push

- [ ] **Step 1: Stage & commit**

```bash
cd ~/bandmatch && git add apps/web
git status  # pregled izmena
git commit -m "fix(avatar): shared UserAvatar komponenta - prikaz stvarne slike na svim mestima

- dodata components/shared/user-avatar.tsx koja ispravno renderuje user.image
- util lib/utils/avatar.ts sa getInitial + deterministicki gradient po hashu imena
- 10 call sites migrirano (navbar, musician-card, profil, sacuvano, bend, poruke, skola, dogadjaji, pozivnice)
- ukloniljene duplirane gradient kopije iz musician-card.tsx"
```

- [ ] **Step 2: Push**

```bash
git push origin main
```

Expected: push uspešan.

---

## Self-Review Checklist

- [x] Svaki od 10 sajtova iz audit-a ima task (Task 3-10)
- [x] Nema placeholder-a (TBD, TODO, "add validation", itd.)
- [x] Svaki step ima eksplicitan kod ili komandu
- [x] Type imena konzistentna: `UserAvatar`, `name`, `image`, `className`, `fallbackClassName` u svim pozivima
- [x] File path-ovi sa tačnim linijama
- [x] Conversation-list posebno obeležen — proveriti da `image` ide kroz Prisma select
- [x] Event RSVP posebno obeležen iz istog razloga
- [x] Band avatari eksplicitno iz scope-a (non-goal)

---

*Created: 2026-04-12*
*Status: Spreman za izvršavanje*
