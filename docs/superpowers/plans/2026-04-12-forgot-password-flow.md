# Forgot Password Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kompletan forgot password flow — user traži reset, dobija email sa linkom, postavi novu lozinku. Koristi iste paterne iz Stage 1.3 (anti-enumeration, rate-limit, token+email, serbian UI) i postojeću infrastrukturu iz 1.2 (`PasswordReset` email template, `TOKEN_TYPES.RESET_PASSWORD`).

**Architecture:**
- **Request:** `/zaboravljena-lozinka` — forma sa email input-om. Submit poziva `requestPasswordReset(email)` — anti-enumeration (uvek success), rate-limit 3/10min, šalje email samo ako je user credentials (ima `passwordHash`).
- **Reset landing:** `/nova-lozinka/[token]` — server component koji **peek**-uje token (validira bez brisanja; novi `peekToken` util). Ako valid, renderuje klijentsku formu sa skrivenim token poljem. Ako invalid, pokazuje "link istekao" UI.
- **Submit new password:** `resetPassword(token, newPassword)` akcija — validira Zod (password schema), atomski konzumira token (`consumeToken`), hash-uje lozinku, update-uje User (takođe postavlja `emailVerified = now()` jer je user dokazao vlasništvo nad email-om).
- **Login page:** ispod password input-a dodaje se "Zaboravljena lozinka?" link ka `/zaboravljena-lozinka`.

**Tech Stack:** Existing — Next.js 15, React 19, TypeScript, NextAuth v5, Prisma 7, bcryptjs, Resend + React Email.

**Non-goals:**
- Session invalidation za druge logged-in uređaje (flag za Phase 6 / Stage 3 — JWT strategija to ne omogućava elegantno)
- Password strength meter (overkill za MVP — ima validacija)
- Account lockout after N failed reset attempts (rate limit je dovoljan za MVP)

---

## File Structure

**Modify:**
- `apps/web/lib/tokens.ts` — dodaj `peekToken(type, token)` fn (validira bez brisanja)
- `apps/web/lib/validators.ts` — izvuci `passwordSchema`, dodaj `resetPasswordSchema`, refaktoriši `registerSchema` da koristi `passwordSchema`
- `apps/web/app/(auth)/prijava/page.tsx` — dodaj "Zaboravljena lozinka?" link ispod password field-a

**Create:**
- `apps/web/actions/reset-password.ts` — `requestPasswordReset(email)`, `resetPassword(token, newPassword)`
- `apps/web/app/(auth)/zaboravljena-lozinka/page.tsx` — request forma (client)
- `apps/web/app/(auth)/nova-lozinka/[token]/page.tsx` — server component (peek token + render form or invalid)
- `apps/web/app/(auth)/nova-lozinka/[token]/form.tsx` — klijentski reset form component

---

## Task 1: Dodati peekToken u lib/tokens.ts

**Files:**
- Modify: `apps/web/lib/tokens.ts`

- [ ] **Step 1: Dodati peekToken funkciju**

Dodati na kraj fajla (posle `invalidateTokens`):

```ts
/**
 * Validira token bez brisanja. Koristi se za server-component provere
 * pre nego što se korisniku pokaže forma (npr. reset password landing).
 * Stvarni consume mora ići kroz `consumeToken` nakon submit-a forme.
 *
 * Vraća email ako je token validan (postoji, pravi tip, nije istekao), inače null.
 */
export async function peekToken(
  type: TokenType,
  token: string,
): Promise<string | null> {
  const record = await db.verificationToken.findUnique({
    where: { token },
  });

  if (!record) return null;

  const parsed = parseIdentifier(record.identifier);
  if (!parsed || parsed.type !== type) return null;

  if (record.expires < new Date()) return null;

  return parsed.email;
}
```

**Key detail:** Koristi postojeći `parseIdentifier` helper (private u tom fajlu). Ne briše ništa — samo čita.

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 2: Refaktorisati validators.ts

**Files:**
- Modify: `apps/web/lib/validators.ts`

- [ ] **Step 1: Izvuci passwordSchema i dodaj resetPasswordSchema**

Trenutni početak fajla (red 1-11):

```ts
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Ime mora imati bar 2 karaktera"),
  email: z.string().email("Unesite validan email"),
  password: z
    .string()
    .min(8, "Lozinka mora imati bar 8 karaktera")
    .regex(/[A-Z]/, "Lozinka mora sadržati veliko slovo")
    .regex(/[0-9]/, "Lozinka mora sadržati broj"),
});
```

Zameniti sa:

```ts
import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Lozinka mora imati bar 8 karaktera")
  .regex(/[A-Z]/, "Lozinka mora sadržati veliko slovo")
  .regex(/[0-9]/, "Lozinka mora sadržati broj");

export const registerSchema = z.object({
  name: z.string().min(2, "Ime mora imati bar 2 karaktera"),
  email: z.string().email("Unesite validan email"),
  password: passwordSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token je obavezan"),
  password: passwordSchema,
});
```

**Key detail:** `loginSchema` ispod (red 13-16) ostaje nepromenjen jer login prihvata bilo koju lozinku (validira se bcrypt-om, ne pravilima — postojeći korisnici možda imaju lozinke koje ne prolaze current pravila).

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS. (registerSchema i dalje radi — passwordSchema je kompatibilan.)

- [ ] **Step 3: Potvrdi postojeće korisnike passwordSchema ne lomi**

```bash
cd /Users/private/bandmatch/apps/web && grep -rn "registerSchema\|passwordSchema\|resetPasswordSchema" actions lib
```

Expected: `registerSchema` se koristi u `actions/auth.ts`. Druge dve se još ne koriste (čekaju Task 3).

---

## Task 3: Napisati actions/reset-password.ts

**Files:**
- Create: `apps/web/actions/reset-password.ts`

- [ ] **Step 1: Napraviti fajl**

```ts
"use server";

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { consumeToken, createToken, invalidateTokens, TOKEN_TYPES } from "@/lib/tokens";
import { resetPasswordSchema } from "@/lib/validators";
import { PasswordReset } from "@/emails/password-reset";

const RESET_EXPIRY_MINUTES = 60;

export async function requestPasswordReset(email: string): Promise<{ success: true }> {
  const normalized = email.trim().toLowerCase();

  const { success } = rateLimit(`reset-request:${normalized}`, 3, 10 * 60 * 1000);
  if (!success) {
    // Anti-enumeration: uvek success, ne otkrivamo rate-limit status
    return { success: true };
  }

  const user = await db.user.findUnique({ where: { email: normalized } });

  // Šaljemo samo ako postoji credentials user (passwordHash) sa imenom.
  // OAuth-only korisnici (bez passwordHash) nisu relevantni — oni resetuju kroz provider-a.
  // Bez imena: template bi pukao (tretiramo kao no-op, anti-enumeration svakako vraća success).
  if (user && user.passwordHash && user.name) {
    await invalidateTokens(TOKEN_TYPES.RESET_PASSWORD, normalized);
    const token = await createToken(TOKEN_TYPES.RESET_PASSWORD, normalized, RESET_EXPIRY_MINUTES);
    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL}/nova-lozinka/${token}`;

    try {
      await sendEmail({
        to: normalized,
        subject: "Resetovanje lozinke za BandMatch",
        react: PasswordReset({ name: user.name, resetUrl }),
      });
    } catch (err) {
      console.error("[reset-request] email send failed", err);
      // I dalje vraćamo success — anti-enumeration
    }
  }

  return { success: true };
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<{ success: true } | { error: string }> {
  const parsed = resetPasswordSchema.safeParse({ token, password: newPassword });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const email = await consumeToken(TOKEN_TYPES.RESET_PASSWORD, parsed.data.token);
  if (!email) {
    return { error: "Link je istekao ili je već iskorišćen. Zatraži novi." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  // Auto-verify email: korisnik je dokazao vlasništvo kroz klik na link iz emaila.
  await db.user.update({
    where: { email },
    data: {
      passwordHash,
      emailVerified: new Date(),
    },
  });

  return { success: true };
}
```

**Key details:**
- `requestPasswordReset` uvek vraća `{ success: true }` (anti-enumeration)
- Try/catch oko sendEmail — ako Resend padne, ne rušimo user action
- `resetPassword` validira kroz Zod (reuse `resetPasswordSchema`), atomski konzumira token, hash-uje novu lozinku, update-uje user
- `emailVerified: new Date()` — auto-verify na uspešnom reset-u (user je dokazao email ownership)
- Token normalizacija nije potrebna (token je random hex, nema case issues)

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 4: /zaboravljena-lozinka stranica (request form)

**Files:**
- Create: `apps/web/app/(auth)/zaboravljena-lozinka/page.tsx`

- [ ] **Step 1: Napraviti client stranicu**

```tsx
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requestPasswordReset } from "@/actions/reset-password";
import { KeyRound } from "lucide-react";

export default function ZaboravljenaLozinkaPage() {
  const [email, setEmail] = useState("");
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email) return;

    startTransition(async () => {
      await requestPasswordReset(email);
      setSent(true);
      toast.success("Ako nalog postoji, link za resetovanje je poslat na tvoj email.");
    });
  }

  return (
    <Card className="border-primary/20 shadow-xl shadow-primary/5">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <KeyRound className="h-7 w-7 text-primary" />
        </div>
        <CardTitle className="text-2xl">Zaboravljena lozinka?</CardTitle>
        <CardDescription>
          Unesi email adresu i poslaćemo ti link za resetovanje lozinke.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isPending || sent}
            />
          </div>
          <Button type="submit" className="w-full" disabled={isPending || sent || !email}>
            {isPending ? "Slanje..." : sent ? "Link poslat" : "Pošalji link za reset"}
          </Button>
        </form>
        <p className="text-center text-sm text-muted-foreground">
          <Link href="/prijava" className="text-primary underline underline-offset-4 hover:text-primary/80">
            Nazad na prijavu
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
```

**Key details:**
- Isti pattern kao `/proveri-email` iz 1.3 (useTransition, sent lock, sonner toast, anti-enumeration kopija)
- Sent state zaključava formu — user ne može da spam-uje
- Nema `Suspense` — ne čita `useSearchParams`

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 5: /nova-lozinka/[token] server component + form

**Files:**
- Create: `apps/web/app/(auth)/nova-lozinka/[token]/page.tsx`
- Create: `apps/web/app/(auth)/nova-lozinka/[token]/form.tsx`

- [ ] **Step 1: Napraviti server page.tsx (peek token)**

```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { peekToken, TOKEN_TYPES } from "@/lib/tokens";
import { XCircle } from "lucide-react";
import { ResetPasswordForm } from "./form";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function NovaLozinkaPage({ params }: Props) {
  const { token } = await params;
  const email = await peekToken(TOKEN_TYPES.RESET_PASSWORD, token);

  if (!email) {
    return (
      <Card className="border-destructive/20 shadow-xl shadow-destructive/5">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
            <XCircle className="h-7 w-7 text-destructive" />
          </div>
          <CardTitle className="text-2xl">Link nije validan</CardTitle>
          <CardDescription>
            Link za resetovanje lozinke je istekao ili je već iskorišćen.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button asChild className="w-full">
            <Link href="/zaboravljena-lozinka">Zatraži novi link</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/prijava">Nazad na prijavu</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <ResetPasswordForm token={token} email={email} />;
}
```

**Key details:**
- Server component — koristi `peekToken` direktno (nije akcija, čista DB operacija)
- Ako invalid → render invalid UI odmah
- Ako valid → prosledi token + email klijentskoj formi
- Email se samo prikazuje u formi (ne šalje sa submit-om — action re-consume token atomski i dobija email iz token record-a)

- [ ] **Step 2: Napraviti klijentski form.tsx**

```tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { resetPassword } from "@/actions/reset-password";
import { Eye, EyeOff, KeyRound } from "lucide-react";

interface Props {
  token: string;
  email: string;
}

export function ResetPasswordForm({ token, email }: Props) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Lozinke se ne poklapaju");
      return;
    }

    startTransition(async () => {
      const result = await resetPassword(token, password);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success("Lozinka je uspešno promenjena. Prijavi se.");
      router.push("/prijava");
    });
  }

  return (
    <Card className="border-primary/20 shadow-xl shadow-primary/5">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <KeyRound className="h-7 w-7 text-primary" />
        </div>
        <CardTitle className="text-2xl">Nova lozinka</CardTitle>
        <CardDescription>
          Postavi novu lozinku za nalog <span className="font-medium">{email}</span>.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">Nova lozinka</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isPending}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Min 8 karaktera, veliko slovo i broj
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm">Potvrdi lozinku</Label>
            <Input
              id="confirm"
              type={showPassword ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              disabled={isPending}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isPending || !password || !confirm}>
            {isPending ? "Čuvanje..." : "Sačuvaj novu lozinku"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          <Link href="/prijava" className="text-primary underline underline-offset-4 hover:text-primary/80">
            Nazad na prijavu
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
```

**Key details:**
- Show/hide password button — pattern iz login/register stranica
- Password + Confirm password — client-side equality check pre submit-a
- Uses server action `resetPassword` — vraća `{success}` ili `{error}`
- Na success: toast + redirect na `/prijava`
- Client-side password rules hint ispod input-a (8 char, veliko slovo, broj) — match-uje server-side validaciju

**Why `form.tsx` a ne `components/...`:** Next.js ignoriše sve fajlove u `app/` direktorijumu koji nisu `page.tsx`/`layout.tsx`/`loading.tsx`/`error.tsx` za rutiranje. Stavljanje `form.tsx` pored `page.tsx` drži srodne stvari zajedno.

- [ ] **Step 3: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 6: Dodati "Zaboravljena lozinka?" link u /prijava page

**Files:**
- Modify: `apps/web/app/(auth)/prijava/page.tsx`

- [ ] **Step 1: Dodati link ispod password input-a**

U password input bloku (trenutno negde oko red 77-85 u post-1.3 verziji, pronaći pattern "Lozinka" label + password input + eye toggle), DODATI link ispod celokupnog password `<div className="space-y-2">` bloka ali PRE `<Button type="submit">`:

Trenutni pattern:
```tsx
<div className="space-y-2">
  <Label htmlFor="password">Lozinka</Label>
  <div className="relative">
    <Input id="password" name="password" type={showPassword ? "text" : "password"} required />
    <button type="button" ...>
      ...
    </button>
  </div>
</div>

<Button type="submit" className="w-full ..." disabled={loading}>
```

Posle zatvaranja password `<div className="space-y-2">` i PRE `<Button type="submit">`, dodati:

```tsx
<div className="text-right">
  <Link
    href="/zaboravljena-lozinka"
    className="text-sm text-muted-foreground hover:text-primary hover:underline underline-offset-4"
  >
    Zaboravljena lozinka?
  </Link>
</div>
```

**Napomena:** `Link` import iz `"next/link"` je već prisutan u fajlu (koristi ga "Registruj se" link na dnu) — ne treba ponovo dodati.

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 7: Finalna verifikacija + commit + push

- [ ] **Step 1: Full type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: exit 0.

- [ ] **Step 2: Verifikovati svi novi fajlovi postoje**

```bash
cd /Users/private/bandmatch/apps/web && ls \
  actions/reset-password.ts \
  "app/(auth)/zaboravljena-lozinka/page.tsx" \
  "app/(auth)/nova-lozinka/[token]/page.tsx" \
  "app/(auth)/nova-lozinka/[token]/form.tsx"
```

Expected: svi 4 fajla listed.

- [ ] **Step 3: Grep provere**

```bash
cd /Users/private/bandmatch/apps/web && grep -n "peekToken\|passwordSchema\|resetPasswordSchema" lib/tokens.ts lib/validators.ts actions/reset-password.ts
```

Expected:
- `lib/tokens.ts`: `export async function peekToken`
- `lib/validators.ts`: `export const passwordSchema`, `export const resetPasswordSchema`
- `actions/reset-password.ts`: uvoz `resetPasswordSchema`, poziv u `resetPassword`

```bash
cd /Users/private/bandmatch/apps/web && grep "Zaboravljena lozinka" "app/(auth)/prijava/page.tsx"
```

Expected: bar 1 match (novi link).

- [ ] **Step 4: Status i stage fajlovi**

```bash
cd /Users/private/bandmatch && git status --short
cd /Users/private/bandmatch && git add \
  apps/web/lib/tokens.ts \
  apps/web/lib/validators.ts \
  apps/web/actions/reset-password.ts \
  "apps/web/app/(auth)/prijava/page.tsx" \
  "apps/web/app/(auth)/zaboravljena-lozinka" \
  "apps/web/app/(auth)/nova-lozinka"
git status --short
```

Expected: 4 nova + 3 modifikovana staged. Plan doc ostaje untracked (commit-ujemo ga zasebno).

- [ ] **Step 5: Feature commit**

```bash
cd /Users/private/bandmatch && git commit -m "$(cat <<'EOF'
feat(auth): forgot password flow — email link za resetovanje lozinke

- /zaboravljena-lozinka: client page sa email input formom (anti-enumeration, rate-limit 3/10min)
- /nova-lozinka/[token]: server component peek-uje token, renderuje formu (ili invalid UI ako token ne važi)
- actions/reset-password.ts: requestPasswordReset + resetPassword (Zod validacija, atomic consume + bcrypt hash + auto-verify email)
- lib/tokens.ts: novi peekToken helper (validira token bez brisanja — koristi se na server-component landing-u)
- lib/validators.ts: izvučen passwordSchema, dodat resetPasswordSchema, registerSchema reuse-uje
- /prijava: dodat "Zaboravljena lozinka?" link ispod password input-a

Auto-verify email prilikom uspešnog reset-a: korisnik koji klikne link iz emaila je dokazao vlasništvo, pa mu postavljamo emailVerified.
EOF
)"
```

NO Co-Authored-By.

- [ ] **Step 6: Push feature + commit plan doc**

```bash
cd /Users/private/bandmatch && git push origin main
cd /Users/private/bandmatch && git add docs/superpowers/plans/2026-04-12-forgot-password-flow.md
git commit -m "docs: add forgot password flow implementation plan"
git push origin main
```

Expected: oba commita na origin/main.

---

## Self-Review Checklist

- [x] `peekToken` ne briše token — samo validira (razlika od `consumeToken`)
- [x] `requestPasswordReset` uvek vraća `{success: true}` (anti-enumeration)
- [x] Rate limit `reset-request:${normalized}` — 3 pokušaja / 10 min
- [x] Šalje samo ako user postoji i ima `passwordHash` (credentials user, ne OAuth-only)
- [x] `invalidateTokens` pre `createToken` — čisti stari tokene
- [x] `sendEmail` try/catch — anti-enumeration svakako vraća success
- [x] `resetPassword` koristi Zod (`resetPasswordSchema`) za validaciju token + password
- [x] `consumeToken` atomski konzumira — race-safe iz Stage 1.2 fix-a
- [x] Nova lozinka hash-ovana bcrypt (saltRounds 12) — ista kao register
- [x] `emailVerified = new Date()` na uspešnom reset-u (auto-verify)
- [x] Token nije normalizovan (random hex, no case issue)
- [x] /nova-lozinka koristi `peekToken` na server component-u (izbegava pre-fetch token burn)
- [x] Form submit atomski konzumira token (consumeToken u akciji)
- [x] Password match proveren client-side pre submit-a
- [x] Client-side password rules hint match-uje server validaciju (8/uppercase/digit)
- [x] "Zaboravljena lozinka?" link vidljiv na /prijava
- [x] OAuth (Google/Facebook) nije pogođen — ne pozivaju reset flow

---

## Follow-ups (van 1.4 scope-a)

Za Phase 6 / Stage 3:
1. **Session invalidation posle reset-a** — implementirati `tokenVersion` polje na User i check u JWT callback-u. Sad postojeće JWT sesije ostaju validne do isteka.
2. **Password strength meter** — UI polish, nije kritično.
3. **Notify email na email change** — kad user promeni lozinku preko Settings (1.5), slati notifikacioni email "lozinka je promenjena". Za reset slučaj — template već postoji od akta 1.2 bi se mogao iskoristiti, ali 1.4 ne spada u scope.
4. **Shared ResendForm komponenta** — DRY refaktor za `/proveri-email` i `/zaboravljena-lozinka` (obe imaju email input + submit + sent lock). Minor.

---

*Created: 2026-04-12*
*Status: Spreman za izvršavanje*
