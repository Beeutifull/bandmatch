# Email + Token Infrastructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Napraviti zajedničku infrastrukturu za email slanje sa React Email templates i sigurno token generisanje/konzumiranje preko `VerificationToken` tabele. Temelj za Stage 1.3 (email verifikacija) i 1.4 (forgot password).

**Architecture:**
- **Tokens:** koristi postojeću `VerificationToken` tabelu sa scoped `identifier` (`verify:email` / `reset:email`). Token = 64-hex-char `crypto.randomBytes(32)`. API: `createToken`, `consumeToken`, `invalidateTokens`.
- **Emails:** React Email komponente u `apps/web/emails/`. Shared `Layout.tsx` sa BandMatch brendom. Resend SDK v4.8 prihvata `react:` prop i koristi `@react-email/render` (već bundled).
- **Email client:** `lib/email.ts` dobija novu `sendEmail({ to, subject, react })` fn. Postojeći `sendNotificationEmail` ostaje netaknut za backward compat.

**Tech Stack:** Resend 4.8 (postoji), `@react-email/components` (dodaje se), React 19, TypeScript, Prisma 7 (`VerificationToken`), `crypto` (Node built-in).

**Non-goals:**
- Password-changed / email-changed confirmation emailovi — u Stage 1.5 (kad pravimo Settings)
- Notification email refactor (koristi staru HTML metodu, radi — ne diramo)
- Email preview dev server — može kasnije ako treba

---

## File Structure

**Create:**
- `apps/web/lib/tokens.ts` — `createToken`, `consumeToken`, `invalidateTokens`, `TOKEN_TYPES` const, `TokenType` type
- `apps/web/emails/components/layout.tsx` — Shared `<EmailLayout>` sa header (logo) + footer (copyright)
- `apps/web/emails/components/button.tsx` — Shared `<EmailButton>` za CTA (da se ne duplira stil)
- `apps/web/emails/verify-email.tsx` — `<VerifyEmail>` template sa `verifyUrl` i `name` propsima
- `apps/web/emails/password-reset.tsx` — `<PasswordReset>` template sa `resetUrl` i `name` propsima

**Modify:**
- `apps/web/lib/email.ts` — dodati `sendEmail({ to, subject, react })`; izvući `FROM_ADDRESS` konstantu
- `apps/web/package.json` — dodati `@react-email/components` u dependencies

---

## Task 1: Instalacija @react-email/components

**Files:**
- Modify: `apps/web/package.json` (preko `pnpm add`)

- [ ] **Step 1: Install paket**

```bash
cd /Users/private/bandmatch/apps/web && pnpm add @react-email/components
```

Expected: paket dodat u `dependencies`, `pnpm-lock.yaml` ažuriran.

- [ ] **Step 2: Verifikacija instalacije**

```bash
cd /Users/private/bandmatch/apps/web && ls node_modules/@react-email/components/package.json && cat node_modules/@react-email/components/package.json | grep version
```

Expected: fajl postoji, verzija ~0.0.x ili novija.

**Napomena:** `@react-email/render@1.1.2` je već bundled kao direktna dependency Resend-a (verified). Ne treba ga instalirati posebno.

---

## Task 2: Token utilities

**Files:**
- Create: `apps/web/lib/tokens.ts`

- [ ] **Step 1: Napraviti `lib/tokens.ts`**

Napisati `apps/web/lib/tokens.ts`:

```ts
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";

export const TOKEN_TYPES = {
  VERIFY_EMAIL: "verify",
  RESET_PASSWORD: "reset",
} as const;

export type TokenType = (typeof TOKEN_TYPES)[keyof typeof TOKEN_TYPES];

const TOKEN_BYTE_LENGTH = 32;

function buildIdentifier(type: TokenType, email: string): string {
  return `${type}:${email.toLowerCase()}`;
}

export async function createToken(
  type: TokenType,
  email: string,
  expiresInMinutes: number,
): Promise<string> {
  const token = randomBytes(TOKEN_BYTE_LENGTH).toString("hex");
  const identifier = buildIdentifier(type, email);
  const expires = new Date(Date.now() + expiresInMinutes * 60 * 1000);

  await db.verificationToken.create({
    data: { identifier, token, expires },
  });

  return token;
}

export async function consumeToken(
  type: TokenType,
  token: string,
): Promise<string | null> {
  const record = await db.verificationToken.findUnique({
    where: { token },
  });

  if (!record) return null;

  const expectedPrefix = `${type}:`;
  if (!record.identifier.startsWith(expectedPrefix)) return null;
  if (record.expires < new Date()) {
    await db.verificationToken
      .delete({ where: { token } })
      .catch(() => undefined);
    return null;
  }

  await db.verificationToken.delete({ where: { token } });
  return record.identifier.slice(expectedPrefix.length);
}

export async function invalidateTokens(
  type: TokenType,
  email: string,
): Promise<void> {
  const identifier = buildIdentifier(type, email);
  await db.verificationToken.deleteMany({ where: { identifier } });
}
```

**Key details:**
- Email normalizovan na lowercase pre storage — sprečava duplikate zbog case-a
- `consumeToken` atomski briše token posle uspešne verifikacije (prevencija replay-a)
- Ako token postoji ali je expired, obriši i vrati null (čišćenje)
- `.catch(() => undefined)` na delete — ako je neko drugi već obrisao (retka trka), ignoriši
- `type` prefix check sprečava da reset token bude upotrebljen kao verify token

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 3: Shared email komponente (Layout + Button)

**Files:**
- Create: `apps/web/emails/components/layout.tsx`
- Create: `apps/web/emails/components/button.tsx`

- [ ] **Step 1: Napraviti `emails/components/layout.tsx`**

```tsx
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";

interface EmailLayoutProps {
  preview: string;
  children: ReactNode;
}

export function EmailLayout({ preview, children }: EmailLayoutProps) {
  return (
    <Html lang="sr">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={header}>
            <Text style={logo}>BandMatch</Text>
          </Section>
          <Section style={content}>{children}</Section>
          <Hr style={divider} />
          <Section style={footer}>
            <Text style={footerText}>
              BandMatch — platforma za povezivanje muzičara u Srbiji
            </Text>
            <Text style={footerSmall}>
              Ova poruka je automatski poslata. Ne odgovarajte na nju.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = {
  backgroundColor: "#f5f5f7",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  margin: "0",
  padding: "24px 12px",
};

const container = {
  backgroundColor: "#ffffff",
  borderRadius: "16px",
  maxWidth: "560px",
  margin: "0 auto",
  overflow: "hidden",
};

const header = {
  backgroundImage: "linear-gradient(135deg, #9d44cc 0%, #7c3aed 100%)",
  padding: "24px",
  textAlign: "center" as const,
};

const logo = {
  color: "#ffffff",
  fontSize: "24px",
  fontWeight: "700",
  letterSpacing: "-0.02em",
  margin: "0",
};

const content = {
  padding: "32px 32px 16px",
};

const divider = {
  borderColor: "#e5e5e7",
  margin: "0 32px",
};

const footer = {
  padding: "16px 32px 24px",
  textAlign: "center" as const,
};

const footerText = {
  color: "#6b7280",
  fontSize: "13px",
  margin: "0 0 4px",
};

const footerSmall = {
  color: "#9ca3af",
  fontSize: "12px",
  margin: "0",
};
```

- [ ] **Step 2: Napraviti `emails/components/button.tsx`**

```tsx
import { Button } from "@react-email/components";

interface EmailButtonProps {
  href: string;
  children: string;
}

export function EmailButton({ href, children }: EmailButtonProps) {
  return (
    <Button href={href} style={style}>
      {children}
    </Button>
  );
}

const style = {
  backgroundColor: "#9d44cc",
  borderRadius: "12px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "15px",
  fontWeight: "600",
  padding: "14px 28px",
  textAlign: "center" as const,
  textDecoration: "none",
};
```

- [ ] **Step 3: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 4: VerifyEmail template

**Files:**
- Create: `apps/web/emails/verify-email.tsx`

- [ ] **Step 1: Napraviti template**

```tsx
import { Heading, Section, Text } from "@react-email/components";
import { EmailButton } from "./components/button";
import { EmailLayout } from "./components/layout";

interface VerifyEmailProps {
  name: string;
  verifyUrl: string;
}

export function VerifyEmail({ name, verifyUrl }: VerifyEmailProps) {
  return (
    <EmailLayout preview="Potvrdi svoju email adresu za BandMatch">
      <Heading style={heading}>Dobrodošao na BandMatch, {name}!</Heading>
      <Text style={paragraph}>
        Da završiš registraciju i aktiviraš nalog, potvrdi svoju email adresu
        klikom na dugme ispod.
      </Text>
      <Section style={buttonWrap}>
        <EmailButton href={verifyUrl}>Potvrdi email</EmailButton>
      </Section>
      <Text style={paragraph}>
        Ako dugme ne radi, kopiraj i nalepi ovaj link u pregledač:
      </Text>
      <Text style={link}>{verifyUrl}</Text>
      <Text style={hint}>
        Link važi 24 sata. Ako se nisi registrovao na BandMatch, ignoriši ovu
        poruku.
      </Text>
    </EmailLayout>
  );
}

VerifyEmail.PreviewProps = {
  name: "Marko",
  verifyUrl: "https://bandmatch.rs/verifikuj-email/test-token",
} satisfies VerifyEmailProps;

export default VerifyEmail;

const heading = {
  color: "#111827",
  fontSize: "22px",
  fontWeight: "700",
  lineHeight: "1.3",
  margin: "0 0 16px",
};

const paragraph = {
  color: "#374151",
  fontSize: "15px",
  lineHeight: "1.6",
  margin: "0 0 16px",
};

const buttonWrap = {
  margin: "24px 0",
  textAlign: "center" as const,
};

const link = {
  color: "#7c3aed",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0 0 24px",
  wordBreak: "break-all" as const,
};

const hint = {
  color: "#6b7280",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0",
};
```

**Why `PreviewProps` and `default` export:** React Email dev server (ako se doda kasnije) koristi ove za live preview bez menjanja runtime koda.

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 5: PasswordReset template

**Files:**
- Create: `apps/web/emails/password-reset.tsx`

- [ ] **Step 1: Napraviti template**

```tsx
import { Heading, Section, Text } from "@react-email/components";
import { EmailButton } from "./components/button";
import { EmailLayout } from "./components/layout";

interface PasswordResetProps {
  name: string;
  resetUrl: string;
}

export function PasswordReset({ name, resetUrl }: PasswordResetProps) {
  return (
    <EmailLayout preview="Resetovanje lozinke za BandMatch">
      <Heading style={heading}>Resetovanje lozinke</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Primili smo zahtev za resetovanje lozinke za tvoj BandMatch nalog.
        Klikni na dugme ispod da postaviš novu lozinku.
      </Text>
      <Section style={buttonWrap}>
        <EmailButton href={resetUrl}>Resetuj lozinku</EmailButton>
      </Section>
      <Text style={paragraph}>
        Ako dugme ne radi, kopiraj i nalepi ovaj link u pregledač:
      </Text>
      <Text style={link}>{resetUrl}</Text>
      <Text style={warning}>
        <strong>Važno:</strong> link važi samo 1 sat. Ako nisi ti zatražio
        resetovanje, ignoriši ovu poruku — tvoja trenutna lozinka ostaje
        netaknuta.
      </Text>
    </EmailLayout>
  );
}

PasswordReset.PreviewProps = {
  name: "Marko",
  resetUrl: "https://bandmatch.rs/resetuj-lozinku/test-token",
} satisfies PasswordResetProps;

export default PasswordReset;

const heading = {
  color: "#111827",
  fontSize: "22px",
  fontWeight: "700",
  lineHeight: "1.3",
  margin: "0 0 16px",
};

const paragraph = {
  color: "#374151",
  fontSize: "15px",
  lineHeight: "1.6",
  margin: "0 0 16px",
};

const buttonWrap = {
  margin: "24px 0",
  textAlign: "center" as const,
};

const link = {
  color: "#7c3aed",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0 0 24px",
  wordBreak: "break-all" as const,
};

const warning = {
  backgroundColor: "#fef3c7",
  borderLeft: "3px solid #f59e0b",
  borderRadius: "6px",
  color: "#78350f",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "8px 0 0",
  padding: "12px 16px",
};
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 6: Proširiti lib/email.ts

**Files:**
- Modify: `apps/web/lib/email.ts` (kompletan rewrite — fajl je mali)

- [ ] **Step 1: Prepisati `lib/email.ts`**

```ts
import type { ReactElement } from "react";
import { Resend } from "resend";

const FROM_ADDRESS = "BandMatch <noreply@bandmatch.rs>";

let resend: Resend | null = null;

function getResend(): Resend | null {
  if (!resend && process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

export async function sendNotificationEmail(
  to: string,
  subject: string,
  html: string,
): Promise<void> {
  const client = getResend();
  if (!client) return;

  await client.emails.send({
    from: FROM_ADDRESS,
    to,
    subject,
    html,
  });
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  react: ReactElement;
}): Promise<void> {
  const client = getResend();
  if (!client) return;

  await client.emails.send({
    from: FROM_ADDRESS,
    to: params.to,
    subject: params.subject,
    react: params.react,
  });
}
```

**Why kompletan rewrite a ne append:** fajl je 22 linije — rewrite je čitljiviji nego surgical edit. Jedino što se menja ponašanje: `FROM_ADDRESS` izvučen kao konstanta, dodat `sendEmail`. `sendNotificationEmail` logika nepromenjena.

- [ ] **Step 2: Verifikovati da postojeći poziv i dalje radi**

```bash
cd /Users/private/bandmatch/apps/web && grep -n "sendNotificationEmail\|sendEmail" actions/notifications.ts
```

Expected: `actions/notifications.ts:5` i dalje importuje `sendNotificationEmail` — nije dirano.

- [ ] **Step 3: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 7: Finalna verifikacija

- [ ] **Step 1: Full type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: exit 0.

- [ ] **Step 2: Provera da je `@react-email/components` dodat u package.json**

```bash
cd /Users/private/bandmatch/apps/web && grep "@react-email/components" package.json
```

Expected: linija `"@react-email/components": "^X.Y.Z",` u `dependencies`.

- [ ] **Step 3: Provera da svi novi fajlovi postoje**

```bash
cd /Users/private/bandmatch/apps/web && ls lib/tokens.ts emails/components/layout.tsx emails/components/button.tsx emails/verify-email.tsx emails/password-reset.tsx
```

Expected: svi fajlovi postoje.

- [ ] **Step 4: Production build (opciono, može preskočiti ako već crven)**

```bash
cd /Users/private/bandmatch/apps/web && pnpm build 2>&1 | tail -30
```

Napomena: `pnpm build` je već crven na main-u zbog pre-existing ESLint `any` errors koje nisu iz ovog plana. Ako novi fajlovi NE uvode nove greške (a ne bi trebalo), to je OK. Cilj je potvrditi da ne pogoršavamo stanje. Ako se pojavi bilo koja NOVA greška vezana za email infra fajlove — popraviti pre commit-a.

- [ ] **Step 5: Smoke test token funkcija (opciono, brzo u Node REPL)**

Ovo je opciono — služi da proveriš da `createToken`/`consumeToken` rade kraj u kraj pre slanja. Ako si siguran u kod, preskoči.

```bash
cd /Users/private/bandmatch/apps/web && node --experimental-strip-types -e "
import('./lib/tokens.js').then(async (m) => {
  const tok = await m.createToken('verify', 'test@test.rs', 5);
  console.log('created:', tok.length, 'chars');
  const email = await m.consumeToken('verify', tok);
  console.log('consumed, email:', email);
  const reused = await m.consumeToken('verify', tok);
  console.log('reused (should be null):', reused);
}).catch(console.error);
"
```

Expected:
- created: 64 chars
- consumed, email: test@test.rs
- reused (should be null): null

**Ako zahteva kompleksan ESM/dotenv setup ili baza nije dostupna, preskoči — task Unit C će testirati kroz stvarnu app upotrebu u Stage 1.3/1.4.**

---

## Task 8: Commit i push

- [ ] **Step 1: Stage & pregled**

```bash
cd /Users/private/bandmatch && git add apps/web
git status
git diff --stat HEAD
```

Expected izmene:
- novi: `apps/web/lib/tokens.ts`, `apps/web/emails/components/layout.tsx`, `apps/web/emails/components/button.tsx`, `apps/web/emails/verify-email.tsx`, `apps/web/emails/password-reset.tsx`
- modifikovan: `apps/web/lib/email.ts`, `apps/web/package.json`, `pnpm-lock.yaml`

- [ ] **Step 2: Commit**

```bash
cd /Users/private/bandmatch && git commit -m "$(cat <<'EOF'
feat(email): token util i React Email infrastruktura

- lib/tokens.ts: createToken / consumeToken / invalidateTokens preko VerificationToken tabele
- emails/: shared Layout + Button komponente, VerifyEmail i PasswordReset templates
- lib/email.ts: sendEmail(react) helper; FROM_ADDRESS konstanta
- dependency: @react-email/components
EOF
)"
```

IMPORTANT: no `Co-Authored-By`, no emojis.

- [ ] **Step 3: Push**

```bash
cd /Users/private/bandmatch && git push origin main
```

---

## Self-Review Checklist

- [x] Token funkcije: create, consume, invalidate — sa type discriminatorom
- [x] Email normalizovan na lowercase (sprečava duplikate)
- [x] Token se briše posle uspešne konzumacije (anti-replay)
- [x] Expired token se čisti na consume
- [x] `consumeToken` validira tip — reset token ne može da verifikuje email
- [x] Shared Layout + Button — ne dupliramo stilove po templateu
- [x] PreviewProps na templatima — kompatibilno sa React Email dev server-om
- [x] Sačuvana backward compat za `sendNotificationEmail`
- [x] FROM_ADDRESS centralizovan kao konstanta
- [x] Serbian copy u templatima (dobrodošao, zdravo, važi, ignoriši)
- [x] Brand: purple gradient u headeru, purple CTA dugmad
- [x] Dependencies: samo `@react-email/components` (render je već u Resend-u)

---

*Created: 2026-04-12*
*Status: Spreman za izvršavanje*
