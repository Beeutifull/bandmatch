# Email Verification Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Povezati infrastructure iz Stage 1.2 u completi email verification flow — register šalje potvrdu linka, postoji `/verifikuj-email/[token]` ruta koja označava user-a kao verifikovanog, login blokira neverifikovane credentials korisnike uz targetiranu poruku + opciju za resend.

**Architecture:**
- **Register:** kreira user-a, šalje verification email, redirektuje na `/proveri-email?email=...` (nema više auto signIn)
- **Verify route:** `/verifikuj-email/[token]` — server component koji poziva `consumeToken` + update user.emailVerified. Prikazuje success ili error ishod.
- **Login block:** `authorize` u `lib/auth.ts` proverava emailVerified nakon password check-a. Ako je `null`, baca `EmailNotVerifiedError extends CredentialsSignin` sa `code = "EmailNotVerified"`. Login page čita `result.code` i pokazuje targetiranu poruku.
- **Resend:** `resendVerificationEmail(email)` akcija — anti-enumeration (uvek success). Rate-limited 3 pokušaja / 10 min po email-u.
- **OAuth users** nisu pogođeni — PrismaAdapter automatski postavlja emailVerified pri Google/Facebook login-u.

**Tech Stack:** Next.js 15 (Server Actions + Server Components), NextAuth v5, React 19, TypeScript, Resend 4.8 + React Email (već instalirano u 1.2), Prisma 7.

**Non-goals:**
- Email change (1.5 Settings)
- Password reset flow (1.4 — sledeći plan)
- Fancy post-verify dashboard onboarding (samo standardni prijava-potom-dashboard flow)

---

## Pre-requisite: Grandfather postojeće user-e

**Pre nego što se aktivira email verification check, moraju se pokrenuti 2 jednokratna SQL-a:**

**A) Normalizovati sve postojeće email-ove na lowercase** — jer nova `authorize` logika radi `findUnique({ where: { email: credentials.email.toLowerCase() } })`. Postojeći redovi sa mešovitim case-om ne bi bili pronađeni.

```sql
UPDATE "user" SET email = LOWER(email) WHERE email != LOWER(email);
```

**B) Grandfather postojeće credentials korisnike (pre-launch test nalozi)** — markirati kao verified da ne budu blokirani na login-u:

```sql
UPDATE "user"
SET "email_verified" = NOW()
WHERE "email_verified" IS NULL
  AND "password_hash" IS NOT NULL;
```

Ili Prisma ekvivalent za oba koraka:

```ts
// A) lowercase normalize
const mixed = await db.$queryRaw`SELECT id, email FROM "user" WHERE email != LOWER(email)`;
for (const row of mixed as Array<{ id: string; email: string }>) {
  await db.user.update({ where: { id: row.id }, data: { email: row.email.toLowerCase() } });
}
// B) grandfather verified
await db.user.updateMany({
  where: { emailVerified: null, passwordHash: { not: null } },
  data: { emailVerified: new Date() },
});
```

**Kad pokrenuti:** nakon što plan bude commit-ovan ali PRE nego što se aktivira produkcija sa novom `authorize` logikom. U dev-u: pre nego što se proba login sa postojećim nalogom.

Alternativa: obriši sve test naloge pre implementacije i testiraj flow od nule.

---

## File Structure

**Create:**
- `apps/web/actions/verify-email.ts` — `verifyEmailToken(token)`, `resendVerificationEmail(email)`, `VerifyResult` type
- `apps/web/app/(auth)/verifikuj-email/[token]/page.tsx` — server component koja handle-uje token
- `apps/web/app/(auth)/proveri-email/page.tsx` — "check your email" landing sa resend UI

**Modify:**
- `apps/web/actions/auth.ts` — `register` šalje verification email, vraća `{ success, email, requiresVerification: true }`
- `apps/web/app/(auth)/registracija/page.tsx` — redirect na `/proveri-email?email=...` umesto auto signIn
- `apps/web/app/(auth)/prijava/page.tsx` — čita `result.code === "EmailNotVerified"`, pokazuje targetiranu poruku + resend dugme
- `apps/web/lib/auth.ts` — autorize proverava `emailVerified`, custom error klasa

---

## Task 1: Verify Email akcije (verifyEmailToken + resendVerificationEmail)

**Files:**
- Create: `apps/web/actions/verify-email.ts`

- [ ] **Step 1: Napisati akcije**

```ts
"use server";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { consumeToken, createToken, invalidateTokens, TOKEN_TYPES } from "@/lib/tokens";
import { VerifyEmail } from "@/emails/verify-email";

const VERIFY_EXPIRY_MINUTES = 24 * 60;

export type VerifyResult =
  | { status: "success"; email: string }
  | { status: "invalid" };

export async function verifyEmailToken(token: string): Promise<VerifyResult> {
  const email = await consumeToken(TOKEN_TYPES.VERIFY_EMAIL, token);
  if (!email) return { status: "invalid" };

  const user = await db.user.findUnique({ where: { email } });
  if (!user) return { status: "invalid" };

  if (!user.emailVerified) {
    await db.user.update({
      where: { email },
      data: { emailVerified: new Date() },
    });
  }

  return { status: "success", email };
}

export async function resendVerificationEmail(email: string): Promise<{ success: true }> {
  const normalized = email.trim().toLowerCase();

  const { success } = rateLimit(`verify-resend:${normalized}`, 3, 10 * 60 * 1000);
  if (!success) {
    // Anti-enumeration: ne otkrivamo razlog. Vraćamo success svejedno.
    return { success: true };
  }

  const user = await db.user.findUnique({ where: { email: normalized } });

  // Šaljemo samo ako user postoji I nije već verifikovan.
  // U svim slučajevima vraćamo success (anti-enumeration).
  if (user && !user.emailVerified && user.name) {
    await invalidateTokens(TOKEN_TYPES.VERIFY_EMAIL, normalized);
    const token = await createToken(TOKEN_TYPES.VERIFY_EMAIL, normalized, VERIFY_EXPIRY_MINUTES);
    const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL}/verifikuj-email/${token}`;

    await sendEmail({
      to: normalized,
      subject: "Potvrdi email za BandMatch",
      react: VerifyEmail({ name: user.name, verifyUrl }),
    });
  }

  return { success: true };
}
```

**Key details:**
- `VerifyResult` tip sa dve varijante (success / invalid). Već-verifikovan user je tretiran kao success (idempotentno — klik na link ne pravi problem ako je user već verifikovan; ali to se može desiti samo ako token postoji, što je retko jer verify-email brise token na consume).
- Ako je user već verified i token se pojavi (ne bi trebalo), `findUnique` nakon `consumeToken` će pronaći user-a, preskače `emailVerified` update (već je true), vraća success. Ako `consumeToken` vrati null — "invalid".
- Resend uvek vraća `{ success: true }` — anti-enumeration.
- Rate limit: 3 resend-a / 10 min po email-u.
- Poziva `invalidateTokens` pre `createToken` — čisti stare tokene za taj email (korisnik koji je izgubio prvi email dobija novi token; stari postaje neupotrebljiv).
- `VerifyEmail(...)` se poziva kao funkcija, ne kao JSX. Resend SDK prihvata `ReactElement` — funkcija vraća `ReactElement`.

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 2: Update register action

**Files:**
- Modify: `apps/web/actions/auth.ts`

- [ ] **Step 1: Prepisati register akciju**

Trenutni register (red 8-44) zameniti sa:

```ts
"use server";

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { registerSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";
import { createToken, invalidateTokens, TOKEN_TYPES } from "@/lib/tokens";
import { VerifyEmail } from "@/emails/verify-email";

const VERIFY_EXPIRY_MINUTES = 24 * 60;

export async function register(formData: FormData) {
  const raw = {
    name: formData.get("name") as string,
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const { success } = rateLimit(`register:${raw.email}`, 5, 15 * 60 * 1000);
  if (!success) return { error: "Previše pokušaja. Sačekajte 15 minuta." };

  const result = registerSchema.safeParse(raw);
  if (!result.success) {
    return { error: result.error.issues[0].message };
  }

  const email = result.data.email.toLowerCase();

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Email je već registrovan" };
  }

  const passwordHash = await bcrypt.hash(result.data.password, 12);

  const user = await db.user.create({
    data: {
      name: result.data.name,
      email,
      passwordHash,
    },
  });

  // Šalji verification email (best-effort — ne rušimo registraciju ako email ne ode)
  try {
    await invalidateTokens(TOKEN_TYPES.VERIFY_EMAIL, email);
    const token = await createToken(TOKEN_TYPES.VERIFY_EMAIL, email, VERIFY_EXPIRY_MINUTES);
    const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL}/verifikuj-email/${token}`;

    await sendEmail({
      to: email,
      subject: "Potvrdi email za BandMatch",
      react: VerifyEmail({ name: user.name ?? "muzičaru", verifyUrl }),
    });
  } catch (err) {
    console.error("[register] verify email send failed", err);
    // User je kreiran, ali email nije stigao. Flow nastavlja — user može resend sa /proveri-email.
  }

  return { success: true, email, requiresVerification: true };
}
```

**Changes:**
- Dodat `email.toLowerCase()` — konzistentnost sa `tokens.ts` identifier formatom
- Nakon user.create, šalje verify email
- Try/catch oko email send-a: ako Resend API padne ili RESEND_API_KEY nije set, user je kreiran, akcija vraća success, user može na /proveri-email da resend-uje
- Vraća `requiresVerification: true` flag (klijent će ga iskoristiti za grananje)

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 3: /verifikuj-email/[token] route

**Files:**
- Create: `apps/web/app/(auth)/verifikuj-email/[token]/page.tsx`

- [ ] **Step 1: Napraviti stranicu**

```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { verifyEmailToken } from "@/actions/verify-email";
import { CheckCircle2, XCircle } from "lucide-react";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function VerifyEmailPage({ params }: Props) {
  const { token } = await params;
  const result = await verifyEmailToken(token);

  if (result.status === "success") {
    return (
      <Card className="border-primary/20 shadow-xl shadow-primary/5">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <CheckCircle2 className="h-7 w-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">Email potvrđen!</CardTitle>
          <CardDescription>
            Tvoj nalog je aktiviran. Sada se možeš prijaviti.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/prijava">Prijavi se</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-destructive/20 shadow-xl shadow-destructive/5">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
          <XCircle className="h-7 w-7 text-destructive" />
        </div>
        <CardTitle className="text-2xl">Link nije validan</CardTitle>
        <CardDescription>
          Link za potvrdu emaila je istekao ili je već iskorišćen.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button asChild className="w-full">
          <Link href="/proveri-email">Pošalji novi link</Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link href="/prijava">Nazad na prijavu</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
```

**Key details:**
- Server component (nema "use client") — poziva akciju direktno
- `params: Promise<...>` — Next.js 15 async params
- Koristi (auth) layout (card wrap je već centered)

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 4: /proveri-email page (resend UI)

**Files:**
- Create: `apps/web/app/(auth)/proveri-email/page.tsx`

- [ ] **Step 1: Napraviti client stranicu**

```tsx
"use client";

import { Suspense, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { resendVerificationEmail } from "@/actions/verify-email";
import { Mail } from "lucide-react";

function ProveriEmailContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);

  function handleResend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email) return;

    startTransition(async () => {
      await resendVerificationEmail(email);
      setSent(true);
      toast.success("Ako nalog postoji i nije potvrđen, link je ponovo poslat na tvoj email.");
    });
  }

  return (
    <Card className="border-primary/20 shadow-xl shadow-primary/5">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Mail className="h-7 w-7 text-primary" />
        </div>
        <CardTitle className="text-2xl">Proveri svoj email</CardTitle>
        <CardDescription>
          {initialEmail
            ? `Poslali smo link za potvrdu na ${initialEmail}. Klikni na link u poruci da aktiviraš nalog.`
            : "Poslali smo ti link za potvrdu emaila. Klikni na link u poruci da aktiviraš nalog."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleResend} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Nije stigao? Unesi email i pošalji ponovo:</Label>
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
            {isPending ? "Slanje..." : sent ? "Link poslat" : "Pošalji ponovo"}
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

export default function ProveriEmailPage() {
  return (
    <Suspense fallback={null}>
      <ProveriEmailContent />
    </Suspense>
  );
}
```

**Key details:**
- `Suspense` wrapper oko `useSearchParams()` — Next.js 15 zahteva
- Disable input + button nakon uspešnog resend-a (anti-abuse UX; rate limit je već server-side)
- `toast.success` sa anti-enumeration tekstom — isti bilo da je email registrovan ili ne
- Pre-fill email iz `?email=` query param-a (popunjen posle register-a)

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 5: Update /registracija page

**Files:**
- Modify: `apps/web/app/(auth)/registracija/page.tsx`

- [ ] **Step 1: Ukloniti auto signIn, redirect na /proveri-email**

Zameniti funkciju `handleSubmit` (trenutni red 20-50):

```tsx
async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  setLoading(true);
  setError(null);

  const formData = new FormData(e.currentTarget);

  const result = await register(formData);
  if (result?.error) {
    setError(result.error);
    setLoading(false);
    return;
  }

  if (result?.success && result.email) {
    router.push(`/proveri-email?email=${encodeURIComponent(result.email)}`);
    return;
  }

  setError("Greška pri registraciji");
  setLoading(false);
}
```

Ukloniti import `signIn from "next-auth/react"` samo ako NIJE korišćen drugde u fajlu (Google/Facebook dugmad ga i dalje koriste — proveri, verovatno treba da ostane). Ako ostaje, nemoj dirati import.

Takođe, ukloniti `const password = formData.get("password") as string;` red (ne koristi se više).

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 6: Update lib/auth.ts (blokiraj unverified u authorize)

**Files:**
- Modify: `apps/web/lib/auth.ts`

- [ ] **Step 1: Dodati import CredentialsSignin i custom error class**

Na vrhu fajla (red 1-8), dodati/modifikovati import-e:

```ts
import NextAuth, { CredentialsSignin } from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Google from "next-auth/providers/google";
import Facebook from "next-auth/providers/facebook";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "./db";

class EmailNotVerifiedError extends CredentialsSignin {
  code = "EmailNotVerified";
}
```

- [ ] **Step 2: Dodati emailVerified check u authorize**

Modifikovati `authorize` callback — zamena trenutnog (red 24-46):

```ts
async authorize(credentials) {
  if (!credentials?.email || !credentials?.password) return null;

  const user = await db.user.findUnique({
    where: { email: (credentials.email as string).toLowerCase() },
  });

  if (!user || !user.passwordHash) return null;

  const isValid = await bcrypt.compare(
    credentials.password as string,
    user.passwordHash,
  );

  if (!isValid) return null;

  if (!user.emailVerified) {
    throw new EmailNotVerifiedError();
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.image,
  };
},
```

**Changes:**
- Normalizovan email lookup na lowercase — konzistentnost sa register-om i token identifier-om
- Nakon password provere, ako nema `emailVerified`, baci custom grešku
- Auth.js v5 hvata ovu grešku i vraća je na client-u kroz `signIn` rezultat (error: "CredentialsSignin", code: "EmailNotVerified")

- [ ] **Step 3: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS. Ako javi TypeScript grešku na `CredentialsSignin` import-u — Auth.js v5 može imati drugačije ime export-a. Proveri `node_modules/next-auth/index.d.ts` i prilagodi (alternative: `import { CredentialsSignin } from "next-auth/errors"`).

---

## Task 7: Update /prijava page (handle EmailNotVerified)

**Files:**
- Modify: `apps/web/app/(auth)/prijava/page.tsx`

- [ ] **Step 1: Modifikovati handleSubmit da čita code**

Trenutni `handleSubmit` (red 19-41) zameniti:

```tsx
async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  setLoading(true);
  setError(null);
  setUnverifiedEmail(null);

  const formData = new FormData(e.currentTarget);
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const result = await signIn("credentials", {
    email,
    password,
    redirect: false,
  });

  if (result?.error) {
    // Auth.js v5: signIn rezultat uključuje `code` kad je authorize bacio CredentialsSignin subklas
    if (result.code === "EmailNotVerified") {
      setUnverifiedEmail(email);
    } else {
      setError("Pogrešan email ili lozinka");
    }
    setLoading(false);
  } else {
    router.push("/dashboard");
    router.refresh();
  }
}
```

- [ ] **Step 2: Dodati state + UI za unverified slučaj**

Posle `const [loading, setLoading] = useState(false);` dodati:

```tsx
const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
```

Zameniti blok koji prikazuje `{error && ...}` (trenutni red 66-70) sa:

```tsx
{error && (
  <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
    {error}
  </div>
)}

{unverifiedEmail && (
  <div className="rounded-md bg-amber-500/10 border border-amber-500/20 p-3 text-sm">
    <p className="font-medium text-amber-900 dark:text-amber-200 mb-2">
      Email nije potvrđen
    </p>
    <p className="text-amber-800 dark:text-amber-300 mb-3">
      Moraš prvo potvrditi email pre prijave.
    </p>
    <Link
      href={`/proveri-email?email=${encodeURIComponent(unverifiedEmail)}`}
      className="inline-block rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
    >
      Idi na potvrdu emaila
    </Link>
  </div>
)}
```

**Pitanje za implementer-a:** ako u praksi `result.code` NE bubble-uje kroz Auth.js v5 (TypeScript kaže da `code` ne postoji na `SignInResponse` tipu), fallback plan:
- Zadrži samo generic "Pogrešan email ili lozinka" error poruku
- Dodaj uvek-vidljiv link ispod forme: "Nije ti stigao verifikacioni email? [Pošalji ponovo]" → redirekt na `/proveri-email`

U tom slučaju, svakako ZADRŽATI blokiranje u `authorize` (baca grešku) — samo se UI razlika gubi.

- [ ] **Step 3: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS. Ako TypeScript ne prepoznaje `result.code` — mora da se ruta sa typecast-om (npr. `(result as { code?: string }).code`) ili fallback na uvek-vidljiv resend link.

---

## Task 8: Finalna verifikacija + commit + push

- [ ] **Step 1: Full type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: exit 0.

- [ ] **Step 2: Confirm new files exist**

```bash
cd /Users/private/bandmatch/apps/web && ls \
  actions/verify-email.ts \
  "app/(auth)/verifikuj-email/[token]/page.tsx" \
  "app/(auth)/proveri-email/page.tsx"
```

Expected: svi postoje.

- [ ] **Step 3: Grep provera**

Proveri da `register` više NE radi auto signIn:

```bash
cd /Users/private/bandmatch/apps/web && grep -A3 "const result = await register" "app/(auth)/registracija/page.tsx"
```

Expected: nakon `register(...)` je `router.push("/proveri-email?email=...`, NEMA poziva `signIn("credentials", { email, password ... })` kao posledica register uspeha.

Proveri da `authorize` ima emailVerified check:

```bash
cd /Users/private/bandmatch/apps/web && grep "emailVerified" lib/auth.ts
```

Expected: bar 1 poklapanje (uslov u authorize).

- [ ] **Step 4: Opcioni smoke test (manual)**

Ako je `.env` konfigurisan sa `RESEND_API_KEY` i `NEXT_PUBLIC_APP_URL`:

1. `pnpm dev` → otvori `/registracija`
2. Pokušaj sa novim email-om (npr. svoj privatni test email)
3. Očekivano: redirect na `/proveri-email?email=...`
4. Proveri inbox — email sa linkom
5. Klikni link → `/verifikuj-email/[token]` → "Email potvrđen!"
6. Idi na `/prijava`, uloguj se — uspeh, redirect na dashboard
7. Testiraj unverified flow: kreiraj novi nalog, NE klikaj link, pokušaj prijavu → očekivano "Email nije potvrđen" UI

Ako `RESEND_API_KEY` nije set, `sendEmail` tihi no-op — flow i dalje radi ali email ne stiže. Manual test preskoči.

- [ ] **Step 5: Stage & commit**

```bash
cd /Users/private/bandmatch && git add \
  apps/web/actions/auth.ts \
  apps/web/actions/verify-email.ts \
  "apps/web/app/(auth)/registracija/page.tsx" \
  "apps/web/app/(auth)/prijava/page.tsx" \
  "apps/web/app/(auth)/verifikuj-email/[token]/page.tsx" \
  "apps/web/app/(auth)/proveri-email/page.tsx" \
  apps/web/lib/auth.ts
git status
```

Expected: 7 fajlova staged (3 nova, 4 modifikovana).

- [ ] **Step 6: Commit**

```bash
cd /Users/private/bandmatch && git commit -m "$(cat <<'EOF'
feat(auth): email verifikacija flow — link u emailu, block login ako nije potvrđen

- register: šalje verifikacioni link preko Resend, redirektuje na /proveri-email (uklonjen auto signIn)
- /verifikuj-email/[token]: server component koja aktivira nalog (consumeToken + User.emailVerified update)
- /proveri-email: check-inbox stranica sa resend formom (3 pokušaja / 10 min, anti-enumeration)
- actions/verify-email.ts: verifyEmailToken + resendVerificationEmail
- lib/auth.ts: authorize baca EmailNotVerifiedError (code: EmailNotVerified), lowercase email lookup
- prijava page: čita result.code i prikazuje targetiranu poruku + link ka /proveri-email

Migration notice: postojeći credentials user-i moraju biti grandfathered pre deploy-a (UPDATE user SET email_verified = NOW() WHERE email_verified IS NULL AND password_hash IS NOT NULL).
EOF
)"
```

NO Co-Authored-By.

- [ ] **Step 7: Push**

```bash
cd /Users/private/bandmatch && git push origin main
```

---

## Self-Review Checklist

- [x] Postojeći user-i grandfather-ovani pre deploy-a — napomena u commit poruci
- [x] Register ne auto-signIn-uje (flow promeni: redirect → /proveri-email)
- [x] Verify token idempotentno (ako je user već verified, vraća success ne duplira update)
- [x] Resend anti-enumeration (uvek success) + rate-limited 3 pokušaja / 10 min
- [x] invalidateTokens pre createToken — čisti stare tokene kad se šalje novi
- [x] authorize normalizuje email na lowercase — konzistentno sa register/tokens
- [x] authorize baca EmailNotVerifiedError posle password check-a (ne otkrivamo da li je email registrovan ako password pogrešan)
- [x] Login page ima fallback plan (ako result.code ne radi, fallback na uvek-vidljiv resend link)
- [x] OAuth (Google/Facebook) — ne diran, PrismaAdapter postavlja emailVerified automatski
- [x] VerifyEmail template koristi APP_URL iz env-a
- [x] Email send u register-u je try/catch — ne ruši registraciju ako Resend padne

---

## Follow-ups za Stage 1.4 (Forgot Password)

Ovaj plan postavlja pattern za 1.4:
- `resendVerificationEmail` pattern (anti-enumeration + rate-limit) direktno se kopira u `requestPasswordReset`
- `/verifikuj-email/[token]` pattern se kopira u `/resetuj-lozinku/[token]` (server component + action)
- Email template `<PasswordReset>` već postoji iz Stage 1.2
- authorize u lib/auth.ts ne treba nove izmene — reset samo menja password preko akcije

---

*Created: 2026-04-12*
*Status: Spreman za izvršavanje*
