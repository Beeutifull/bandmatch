# Settings Page Implementation Plan (/podesavanja)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kompletna `/podesavanja` stranica sa 4 sekcije — promena lozinke, promena email-a, notifikacione preference, brisanje naloga (ZZPL). Temelji zaključuju Stage 1 (app-completeness kritično).

**Architecture:**
- **Schema:** Dodati 4 polja na `User`: `pendingEmail`, `pendingEmailToken @unique`, `pendingEmailExpiry`, `emailNotifications Boolean @default(true)`
- **Password change:** Autentifikovana akcija, bcrypt compare trenutne + hash nove + update + `PasswordChanged` notifikacioni email
- **Email change:** Dvofazni flow — zahtev postavi pendingEmail/Token/Expiry na User i šalje `ConfirmNewEmail` template NOVOM emailu; `/potvrdi-novi-email/[token]` server ruta zamenjuje `user.email` + postavlja `emailVerified` + šalje `EmailChanged` STAROM emailu (security awareness)
- **Notification preferences:** Jedan boolean toggle. `actions/notifications.ts` proverava `user.emailNotifications` pre slanja email-a (transakcioni emailovi — verify, reset, password-changed — nisu pogođeni)
- **Account deletion:** Re-auth password dialog (AlertDialog), zatim Prisma `$transaction` koji briše svih 11 non-cascading relacija + User; cascade čisti Account/Session/MusicianProfile/Media/Notification; posle → signOut
- **UI:** Server component `/podesavanja/page.tsx` fetch-uje user state, deleguje na 4 klijent sekcije (password/email/notifications/delete)

**Tech Stack:** Next.js 15 (Server Actions), NextAuth v5, Prisma 7, React 19, shadcn/ui (+ novi Switch + AlertDialog), bcryptjs, Resend + React Email.

**Non-goals:**
- Granularne notification preference po tipu (samo on/off za sve email notifikacije)
- Session invalidation na drugim uređajima (Phase 6 tech-debt — flag za kasnije)
- Soft delete/anonimizacija (hard delete je MVP scope — pre-launch)
- 2FA, OAuth unlink UI, username change (van scope-a)

---

## Pre-requisite: Schema migracija

Pre kodiranja: pokrenuti Prisma migration sa sledećim dodacima na `User` model (`apps/web/prisma/schema.prisma`, posle reda 63 — pre relations):

```prisma
  pendingEmail       String?   @map("pending_email")
  pendingEmailToken  String?   @unique @map("pending_email_token")
  pendingEmailExpiry DateTime? @map("pending_email_expiry")
  emailNotifications Boolean   @default(true) @map("email_notifications")
```

Pokrenuti:

```bash
cd /Users/private/bandmatch/apps/web && pnpm prisma migrate dev --name settings_fields
```

Expected: nova migracija u `prisma/migrations/TIMESTAMP_settings_fields/`.

---

## File Structure

**Create:**
- `apps/web/emails/password-changed.tsx` — notifikacioni template "Lozinka je promenjena"
- `apps/web/emails/email-changed.tsx` — notifikacioni template NA STARI email "Email je promenjen"
- `apps/web/emails/confirm-new-email.tsx` — verify link NA NOVI email
- `apps/web/actions/settings.ts` — `changePassword`, `requestEmailChange`, `verifyEmailChange`, `updateNotificationPreferences`, `deleteAccount`
- `apps/web/app/(app)/podesavanja/page.tsx` — server component (fetch user + render 4 sekcije)
- `apps/web/app/(app)/podesavanja/password-section.tsx` — klijent forma
- `apps/web/app/(app)/podesavanja/email-section.tsx` — klijent forma
- `apps/web/app/(app)/podesavanja/notifications-section.tsx` — klijent toggle
- `apps/web/app/(app)/podesavanja/delete-section.tsx` — klijent dialog
- `apps/web/app/(auth)/potvrdi-novi-email/[token]/page.tsx` — server ruta za verify

**Modify:**
- `apps/web/prisma/schema.prisma` — dodaj 4 polja na User
- `apps/web/lib/validators.ts` — dodati `changePasswordSchema`, `emailChangeSchema`
- `apps/web/actions/notifications.ts` — check `user.emailNotifications` pre slanja

**Install (shadcn):**
- `apps/web/components/ui/switch.tsx` (već koristi Radix — `@radix-ui/react-switch` treba dodati)
- `apps/web/components/ui/alert-dialog.tsx` (`@radix-ui/react-alert-dialog`)

---

## Task 1: Schema migracija + shadcn komponente

**Files:**
- Modify: `apps/web/prisma/schema.prisma`
- Install: shadcn Switch + AlertDialog

- [ ] **Step 1: Ažurirati User model**

U `apps/web/prisma/schema.prisma`, pronaći User model (od reda 54). Nakon `lastActiveAt` (red 63) a PRE `accounts` relacije (red 65), dodati:

```prisma
  pendingEmail       String?   @map("pending_email")
  pendingEmailToken  String?   @unique @map("pending_email_token")
  pendingEmailExpiry DateTime? @map("pending_email_expiry")
  emailNotifications Boolean   @default(true) @map("email_notifications")
```

- [ ] **Step 2: Pokrenuti migraciju**

```bash
cd /Users/private/bandmatch/apps/web && pnpm prisma migrate dev --name settings_fields
```

Expected: migracija kreirana i primenjena, Prisma klijent regeneriran.

- [ ] **Step 3: Instalirati shadcn Switch**

```bash
cd /Users/private/bandmatch/apps/web && pnpm add @radix-ui/react-switch
```

Zatim, napraviti `apps/web/components/ui/switch.tsx` sa standardnim shadcn sadržajem:

```tsx
"use client"

import * as React from "react"
import * as SwitchPrimitive from "@radix-ui/react-switch"

import { cn } from "@/lib/utils"

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer data-[state=checked]:bg-primary data-[state=unchecked]:bg-input focus-visible:border-ring focus-visible:ring-ring/50 inline-flex h-[1.15rem] w-8 shrink-0 items-center rounded-full border border-transparent shadow-xs transition-all outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "bg-background pointer-events-none block size-4 rounded-full ring-0 transition-transform data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
```

- [ ] **Step 4: Instalirati shadcn AlertDialog**

```bash
cd /Users/private/bandmatch/apps/web && pnpm add @radix-ui/react-alert-dialog
```

Napraviti `apps/web/components/ui/alert-dialog.tsx` (skraćen shadcn boilerplate):

```tsx
"use client"

import * as React from "react"
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

function AlertDialog({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function AlertDialogTrigger({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
}

function AlertDialogPortal({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
}

function AlertDialogOverlay({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50",
        className,
      )}
      {...props}
    />
  )
}

function AlertDialogContent({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Content>) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        className={cn(
          "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg duration-200 sm:max-w-lg",
          className,
        )}
        {...props}
      />
    </AlertDialogPortal>
  )
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      {...props}
    />
  )
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("text-lg font-semibold", className)}
      {...props}
    />
  )
}

function AlertDialogDescription({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  )
}

function AlertDialogAction({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Action>) {
  return (
    <AlertDialogPrimitive.Action
      className={cn(buttonVariants(), className)}
      {...props}
    />
  )
}

function AlertDialogCancel({ className, ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Cancel>) {
  return (
    <AlertDialogPrimitive.Cancel
      className={cn(buttonVariants({ variant: "outline" }), className)}
      {...props}
    />
  )
}

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
}
```

- [ ] **Step 5: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 2: 3 nova email templates

**Files:**
- Create: `apps/web/emails/password-changed.tsx`
- Create: `apps/web/emails/email-changed.tsx`
- Create: `apps/web/emails/confirm-new-email.tsx`

- [ ] **Step 1: PasswordChanged template**

`apps/web/emails/password-changed.tsx`:

```tsx
import { Heading, Section, Text } from "@react-email/components";
import { EmailLayout } from "./components/layout";

interface PasswordChangedProps {
  name: string;
}

export function PasswordChanged({ name }: PasswordChangedProps) {
  return (
    <EmailLayout preview="Tvoja BandMatch lozinka je promenjena">
      <Heading style={heading}>Lozinka je promenjena</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Obaveštavamo te da je lozinka za tvoj BandMatch nalog upravo promenjena.
      </Text>
      <Section style={warningBox}>
        <Text style={warningText}>
          <strong>Ako nisi ti napravio ovu izmenu,</strong> odmah zatraži
          resetovanje lozinke sa strane za prijavu i kontaktiraj nas.
        </Text>
      </Section>
    </EmailLayout>
  );
}

PasswordChanged.PreviewProps = { name: "Marko" } satisfies PasswordChangedProps;

export default PasswordChanged;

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

const warningBox = {
  backgroundColor: "#fef3c7",
  borderLeft: "3px solid #f59e0b",
  borderRadius: "6px",
  padding: "12px 16px",
  margin: "16px 0 0",
};

const warningText = {
  color: "#78350f",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0",
};
```

- [ ] **Step 2: EmailChanged template (na STARI email)**

`apps/web/emails/email-changed.tsx`:

```tsx
import { Heading, Section, Text } from "@react-email/components";
import { EmailLayout } from "./components/layout";

interface EmailChangedProps {
  name: string;
  newEmail: string;
}

export function EmailChanged({ name, newEmail }: EmailChangedProps) {
  return (
    <EmailLayout preview="Email adresa na BandMatch nalogu je promenjena">
      <Heading style={heading}>Email adresa je promenjena</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Email adresa na tvom BandMatch nalogu je promenjena na:
      </Text>
      <Text style={emailDisplay}>{newEmail}</Text>
      <Section style={warningBox}>
        <Text style={warningText}>
          <strong>Ako nisi ti napravio ovu izmenu,</strong> kontaktiraj nas
          odmah — tvoj nalog je možda kompromitovan.
        </Text>
      </Section>
    </EmailLayout>
  );
}

EmailChanged.PreviewProps = {
  name: "Marko",
  newEmail: "novi@example.com",
} satisfies EmailChangedProps;

export default EmailChanged;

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

const emailDisplay = {
  backgroundColor: "#f3f4f6",
  borderRadius: "6px",
  color: "#111827",
  fontFamily: "monospace",
  fontSize: "14px",
  padding: "10px 14px",
  margin: "0 0 16px",
};

const warningBox = {
  backgroundColor: "#fef3c7",
  borderLeft: "3px solid #f59e0b",
  borderRadius: "6px",
  padding: "12px 16px",
  margin: "16px 0 0",
};

const warningText = {
  color: "#78350f",
  fontSize: "13px",
  lineHeight: "1.5",
  margin: "0",
};
```

- [ ] **Step 3: ConfirmNewEmail template (verify link NA NOVI email)**

`apps/web/emails/confirm-new-email.tsx`:

```tsx
import { Heading, Section, Text } from "@react-email/components";
import { EmailButton } from "./components/button";
import { EmailLayout } from "./components/layout";

interface ConfirmNewEmailProps {
  name: string;
  confirmUrl: string;
}

export function ConfirmNewEmail({ name, confirmUrl }: ConfirmNewEmailProps) {
  return (
    <EmailLayout preview="Potvrdi novu email adresu za BandMatch">
      <Heading style={heading}>Potvrdi novu email adresu</Heading>
      <Text style={paragraph}>Zdravo {name},</Text>
      <Text style={paragraph}>
        Zatražio si promenu email adrese na svom BandMatch nalogu. Klikni na
        dugme ispod da potvrdiš novu adresu.
      </Text>
      <Section style={buttonWrap}>
        <EmailButton href={confirmUrl}>Potvrdi novi email</EmailButton>
      </Section>
      <Text style={paragraph}>Ako dugme ne radi, kopiraj ovaj link:</Text>
      <Text style={link}>{confirmUrl}</Text>
      <Text style={hint}>
        Link važi 24 sata. Stara adresa ostaje aktivna dok ne potvrdiš novu.
      </Text>
    </EmailLayout>
  );
}

ConfirmNewEmail.PreviewProps = {
  name: "Marko",
  confirmUrl: "https://bandmatch.rs/potvrdi-novi-email/test-token",
} satisfies ConfirmNewEmailProps;

export default ConfirmNewEmail;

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

- [ ] **Step 4: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 3: Validators proširenje

**Files:**
- Modify: `apps/web/lib/validators.ts`

- [ ] **Step 1: Dodati changePasswordSchema i emailChangeSchema**

Nakon `resetPasswordSchema` (red ~17), dodati:

```ts
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Unesite trenutnu lozinku"),
  newPassword: passwordSchema,
});

export const emailChangeSchema = z.object({
  newEmail: z.string().email("Unesite validan email"),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Unesite lozinku za potvrdu"),
});
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 4: actions/settings.ts

**Files:**
- Create: `apps/web/actions/settings.ts`

- [ ] **Step 1: Napisati sve 5 akcija**

```ts
"use server";

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { auth, signOut } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import {
  changePasswordSchema,
  emailChangeSchema,
  deleteAccountSchema,
} from "@/lib/validators";
import { PasswordChanged } from "@/emails/password-changed";
import { EmailChanged } from "@/emails/email-changed";
import { ConfirmNewEmail } from "@/emails/confirm-new-email";

const EMAIL_CHANGE_EXPIRY_MINUTES = 24 * 60;

// ==================== PASSWORD CHANGE ====================

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user || !user.passwordHash) {
    return { error: "Korisnik ne postoji ili koristi OAuth prijavu" };
  }

  const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!valid) return { error: "Trenutna lozinka nije tačna" };

  const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: newHash },
  });

  // Notifikacioni email (best-effort; ne ruši akciju ako padne)
  try {
    await sendEmail({
      to: user.email,
      subject: "Lozinka je promenjena — BandMatch",
      react: PasswordChanged({ name: user.name }),
    });
  } catch (err) {
    console.error("[change-password] notify email failed", err);
  }

  return { success: true };
}

// ==================== EMAIL CHANGE REQUEST ====================

export async function requestEmailChange(
  newEmail: string,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  const parsed = emailChangeSchema.safeParse({ newEmail });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const normalized = parsed.data.newEmail.trim().toLowerCase();

  // Rate limit: 3 pokušaja po korisniku / 10 min
  const { success } = rateLimit(`email-change:${session.user.id}`, 3, 10 * 60 * 1000);
  if (!success) {
    return { error: "Previše pokušaja. Sačekaj 10 minuta." };
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user) return { error: "Korisnik ne postoji" };

  if (user.email === normalized) {
    return { error: "Ovo je već tvoja trenutna email adresa" };
  }

  // Check if new email is taken by another user
  const taken = await db.user.findUnique({ where: { email: normalized } });
  if (taken) return { error: "Ovaj email je već zauzet" };

  const token = randomBytes(32).toString("hex");
  const expiry = new Date(Date.now() + EMAIL_CHANGE_EXPIRY_MINUTES * 60 * 1000);

  await db.user.update({
    where: { id: user.id },
    data: {
      pendingEmail: normalized,
      pendingEmailToken: token,
      pendingEmailExpiry: expiry,
    },
  });

  const confirmUrl = `${process.env.NEXT_PUBLIC_APP_URL}/potvrdi-novi-email/${token}`;

  try {
    await sendEmail({
      to: normalized,
      subject: "Potvrdi novu email adresu — BandMatch",
      react: ConfirmNewEmail({ name: user.name, confirmUrl }),
    });
  } catch (err) {
    console.error("[email-change-request] email send failed", err);
    return { error: "Greška pri slanju emaila. Pokušaj kasnije." };
  }

  return { success: true };
}

// ==================== EMAIL CHANGE VERIFY ====================

export type EmailChangeResult =
  | { status: "success"; newEmail: string }
  | { status: "invalid" };

export async function verifyEmailChange(token: string): Promise<EmailChangeResult> {
  const user = await db.user.findUnique({
    where: { pendingEmailToken: token },
  });

  if (!user || !user.pendingEmail || !user.pendingEmailExpiry) {
    return { status: "invalid" };
  }

  if (user.pendingEmailExpiry < new Date()) {
    // Clear expired request
    await db.user.update({
      where: { id: user.id },
      data: {
        pendingEmail: null,
        pendingEmailToken: null,
        pendingEmailExpiry: null,
      },
    });
    return { status: "invalid" };
  }

  // Re-check new email not taken between request and confirm (unique race)
  const conflict = await db.user.findUnique({ where: { email: user.pendingEmail } });
  if (conflict && conflict.id !== user.id) {
    await db.user.update({
      where: { id: user.id },
      data: {
        pendingEmail: null,
        pendingEmailToken: null,
        pendingEmailExpiry: null,
      },
    });
    return { status: "invalid" };
  }

  const oldEmail = user.email;
  const newEmail = user.pendingEmail;

  await db.user.update({
    where: { id: user.id },
    data: {
      email: newEmail,
      emailVerified: new Date(),
      pendingEmail: null,
      pendingEmailToken: null,
      pendingEmailExpiry: null,
    },
  });

  // Notify OLD email (security awareness; best-effort)
  try {
    await sendEmail({
      to: oldEmail,
      subject: "Email adresa je promenjena — BandMatch",
      react: EmailChanged({ name: user.name, newEmail }),
    });
  } catch (err) {
    console.error("[email-change-verify] notify email failed", err);
  }

  return { status: "success", newEmail };
}

// ==================== NOTIFICATION PREFERENCES ====================

export async function updateNotificationPreferences(
  emailNotifications: boolean,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  await db.user.update({
    where: { id: session.user.id },
    data: { emailNotifications },
  });

  return { success: true };
}

// ==================== ACCOUNT DELETE ====================

export async function deleteAccount(
  password: string,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  const parsed = deleteAccountSchema.safeParse({ password });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user || !user.passwordHash) {
    return { error: "Korisnik ne postoji ili koristi OAuth prijavu" };
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) return { error: "Lozinka nije tačna" };

  const userId = user.id;

  // Delete all user-related data in a single transaction.
  // Order: delete references FROM user outward, then bands they created (cascades),
  // then events they created (cascades), then the user (cascades: Account, Session,
  // MusicianProfile, Media, Notification).
  await db.$transaction([
    db.bandInvite.deleteMany({
      where: { OR: [{ invitedUserId: userId }, { invitedById: userId }] },
    }),
    db.bandMember.deleteMany({ where: { userId } }),
    db.band.deleteMany({ where: { createdById: userId } }),
    db.review.deleteMany({
      where: { OR: [{ reviewerId: userId }, { reviewedId: userId }] },
    }),
    db.report.deleteMany({
      where: { OR: [{ reporterId: userId }, { reportedId: userId }] },
    }),
    db.savedProfile.deleteMany({
      where: { OR: [{ saverId: userId }, { savedId: userId }] },
    }),
    db.schoolVerification.deleteMany({ where: { userId } }),
    db.eventRSVP.deleteMany({ where: { userId } }),
    db.event.deleteMany({ where: { creatorId: userId } }),
    db.message.deleteMany({ where: { senderId: userId } }),
    db.conversationParticipant.deleteMany({ where: { userId } }),
    db.user.delete({ where: { id: userId } }),
  ]);

  // Sign out after delete — server-side signOut invalidates JWT on next request
  await signOut({ redirect: false });

  return { success: true };
}
```

**Key details:**
- `changePassword`: auth check, bcrypt compare current, hash new, update, best-effort notify email
- `requestEmailChange`: auth check, validate new email, rate-limit, check not self, check not taken, generate 32-byte hex token, set 3 User fields, send ConfirmNewEmail to NEW email
- `verifyEmailChange`: lookup by token, expiry check, re-check uniqueness (race safety), update email + emailVerified + clear pending, notify OLD email
- `updateNotificationPreferences`: auth check, update flag
- `deleteAccount`: auth check, Zod, bcrypt re-auth, `$transaction` with 12 ops (11 manual + user delete), signOut at end

**Why field name mapping:** Prisma uses `createdBy` relation which references the field `createdById` in Band model. Verify exact field names when implementing (they may differ — `senderId` vs `userId`, `creatorId` vs `createdById`, etc.). If in doubt, read `prisma/schema.prisma` first.

- [ ] **Step 2: Verifikovati field imena u schemi**

Pre prvog pokretanja tsc, pretraži schemu za tačna field imena:

```bash
cd /Users/private/bandmatch/apps/web && grep -nE "(senderId|creatorId|createdById|reviewerId|reviewedId|reporterId|reportedId|saverId|savedId|invitedUserId|invitedById)" prisma/schema.prisma
```

Ako neko polje ne postoji pod tim imenom, prilagodi akciju. Postojeće konvencije: Prisma Client regenerisan nakon migracije će TypeScript-vati field imena, pa `pnpm tsc --noEmit` odmah otkriva problem.

- [ ] **Step 3: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS. Ako ne prolazi zbog field name mismatch-a, popravi i ponovi.

---

## Task 5: /potvrdi-novi-email/[token] route

**Files:**
- Create: `apps/web/app/(auth)/potvrdi-novi-email/[token]/page.tsx`

- [ ] **Step 1: Napraviti server stranicu**

```tsx
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { verifyEmailChange } from "@/actions/settings";
import { CheckCircle2, XCircle } from "lucide-react";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function PotvrdiNoviEmailPage({ params }: Props) {
  const { token } = await params;
  const result = await verifyEmailChange(token);

  if (result.status === "success") {
    return (
      <Card className="border-primary/20 shadow-xl shadow-primary/5">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <CheckCircle2 className="h-7 w-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">Email adresa potvrđena</CardTitle>
          <CardDescription>
            Tvoja nova email adresa je sada aktivna:{" "}
            <span className="font-medium">{result.newEmail}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/podesavanja">Idi na podešavanja</Link>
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
          Link za potvrdu nove email adrese je istekao ili je već iskorišćen.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild className="w-full">
          <Link href="/podesavanja">Nazad na podešavanja</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 6: Settings stranica + 4 sekcije

**Files:**
- Create: `apps/web/app/(app)/podesavanja/page.tsx`
- Create: `apps/web/app/(app)/podesavanja/password-section.tsx`
- Create: `apps/web/app/(app)/podesavanja/email-section.tsx`
- Create: `apps/web/app/(app)/podesavanja/notifications-section.tsx`
- Create: `apps/web/app/(app)/podesavanja/delete-section.tsx`

- [ ] **Step 1: Server component page.tsx**

```tsx
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Separator } from "@/components/ui/separator";
import { PasswordSection } from "./password-section";
import { EmailSection } from "./email-section";
import { NotificationsSection } from "./notifications-section";
import { DeleteSection } from "./delete-section";

export default async function PodesavanjaPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/prijava");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      email: true,
      pendingEmail: true,
      emailNotifications: true,
      passwordHash: true,
    },
  });

  if (!user) redirect("/prijava");

  const isCredentials = !!user.passwordHash;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Podešavanja</h1>
        <p className="text-muted-foreground mt-1">
          Upravljaj svojim nalogom i preferencijama.
        </p>
      </div>

      {isCredentials && <PasswordSection />}
      {isCredentials && <Separator />}

      <EmailSection currentEmail={user.email} pendingEmail={user.pendingEmail} />
      <Separator />

      <NotificationsSection initialValue={user.emailNotifications} />
      <Separator />

      {isCredentials && <DeleteSection />}
    </div>
  );
}
```

**Key detail:** `isCredentials = !!user.passwordHash` — OAuth-only users ne mogu promeniti lozinku niti obrisati nalog putem password re-auth (skriva se ili pokazuje alt UI). Za MVP samo sakriva.

- [ ] **Step 2: password-section.tsx**

```tsx
"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { changePassword } from "@/actions/settings";
import { Eye, EyeOff } from "lucide-react";

export function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (next !== confirm) {
      setError("Nove lozinke se ne poklapaju");
      return;
    }

    startTransition(async () => {
      const result = await changePassword(current, next);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success("Lozinka je uspešno promenjena");
      setCurrent("");
      setNext("");
      setConfirm("");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Promena lozinke</CardTitle>
        <CardDescription>Postavi novu lozinku za nalog.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="current">Trenutna lozinka</Label>
            <div className="relative">
              <Input
                id="current"
                type={show ? "text" : "password"}
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                required
                disabled={isPending}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="next">Nova lozinka</Label>
            <Input
              id="next"
              type={show ? "text" : "password"}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
              disabled={isPending}
            />
            <p className="text-xs text-muted-foreground">
              Min 8 karaktera, veliko slovo i broj
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Potvrdi novu lozinku</Label>
            <Input
              id="confirm"
              type={show ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              disabled={isPending}
            />
          </div>
          <Button type="submit" disabled={isPending || !current || !next || !confirm}>
            {isPending ? "Čuvanje..." : "Sačuvaj novu lozinku"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 3: email-section.tsx**

```tsx
"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requestEmailChange } from "@/actions/settings";

interface Props {
  currentEmail: string;
  pendingEmail: string | null;
}

export function EmailSection({ currentEmail, pendingEmail }: Props) {
  const [newEmail, setNewEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await requestEmailChange(newEmail);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success("Link za potvrdu nove adrese je poslat. Proveri inbox.");
      setNewEmail("");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Email adresa</CardTitle>
        <CardDescription>
          Trenutna adresa: <span className="font-medium">{currentEmail}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {pendingEmail && (
          <div className="rounded-md bg-amber-500/10 border border-amber-500/20 p-3 text-sm">
            <p className="font-medium text-amber-900 dark:text-amber-200 mb-1">
              Pending promena
            </p>
            <p className="text-amber-800 dark:text-amber-300">
              Zahtev za promenu na <span className="font-medium">{pendingEmail}</span>{" "}
              je poslat. Proveri inbox na toj adresi i klikni link za potvrdu.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="newEmail">Nova email adresa</Label>
            <Input
              id="newEmail"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
              disabled={isPending}
            />
            <p className="text-xs text-muted-foreground">
              Poslaćemo link za potvrdu na novu adresu. Stara ostaje aktivna dok ne potvrdiš.
            </p>
          </div>
          <Button type="submit" disabled={isPending || !newEmail}>
            {isPending ? "Slanje..." : "Promeni email"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 4: notifications-section.tsx**

```tsx
"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { updateNotificationPreferences } from "@/actions/settings";

interface Props {
  initialValue: boolean;
}

export function NotificationsSection({ initialValue }: Props) {
  const [enabled, setEnabled] = useState(initialValue);
  const [isPending, startTransition] = useTransition();

  function handleToggle(checked: boolean) {
    setEnabled(checked);  // optimistic
    startTransition(async () => {
      const result = await updateNotificationPreferences(checked);
      if ("error" in result) {
        setEnabled(!checked);  // rollback
        toast.error(result.error);
      } else {
        toast.success(
          checked ? "Email notifikacije uključene" : "Email notifikacije isključene",
        );
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifikacije</CardTitle>
        <CardDescription>
          Upravljaj kako te obaveštavamo o aktivnosti na platformi.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="email-notifications">Email notifikacije</Label>
            <p className="text-sm text-muted-foreground">
              Primaj email za nove poruke i match-ove. Security emailovi (verifikacija,
              reset lozinke) se i dalje šalju.
            </p>
          </div>
          <Switch
            id="email-notifications"
            checked={enabled}
            onCheckedChange={handleToggle}
            disabled={isPending}
          />
        </div>
      </CardContent>
    </Card>
  );
}
```

**Key detail:** Optimistic update — UI se menja odmah, ako server odbije rollback-uje state.

- [ ] **Step 5: delete-section.tsx**

```tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { deleteAccount } from "@/actions/settings";
import { Trash2 } from "lucide-react";

export function DeleteSection() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  function handleConfirm() {
    setError(null);
    if (!password) {
      setError("Unesi lozinku za potvrdu");
      return;
    }
    startTransition(async () => {
      const result = await deleteAccount(password);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success("Nalog je obrisan");
      setOpen(false);
      router.push("/");
      router.refresh();
    });
  }

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle className="text-destructive">Obriši nalog</CardTitle>
        <CardDescription>
          Trajno brisanje naloga i svih povezanih podataka. Ova akcija je nepovratna.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">
              <Trash2 className="h-4 w-4 mr-2" />
              Obriši nalog
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Trajno brisanje naloga</AlertDialogTitle>
              <AlertDialogDescription>
                Ovo će obrisati tvoj profil, sve poruke, bendove koje si kreirao/la,
                događaje, recenzije, i sve povezane podatke. Akcija je nepovratna.
                Za potvrdu unesi lozinku.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2">
              {error && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              <Label htmlFor="delete-password">Lozinka</Label>
              <Input
                id="delete-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isPending}
                autoFocus
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>Otkaži</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-destructive/90"
                onClick={(e) => {
                  e.preventDefault();  // don't close dialog until async completes
                  handleConfirm();
                }}
                disabled={isPending}
              >
                {isPending ? "Brisanje..." : "Potvrdi brisanje"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
```

**Key details:**
- `AlertDialogAction onClick={(e) => { e.preventDefault(); ... }}` — sprečava auto-close dok se akcija izvršava
- Posle uspeha: router.push na landing + router.refresh() da session bude pokupljen kao null

- [ ] **Step 6: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 7: Integrate emailNotifications check u notifications.ts

**Files:**
- Modify: `apps/web/actions/notifications.ts`

- [ ] **Step 1: Dodati check u createNotification**

Trenutni kod (red 33-44):

```ts
if (type === "NEW_MESSAGE" || type === "NEW_MATCH") {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true },
  });
  if (user?.email) {
    await sendNotificationEmail(
      user.email,
      escapeHtml(title),
      `<p>Zdravo ${escapeHtml(user.name)},</p>...`,
    );
  }
}
```

Zameniti sa (dodaje `emailNotifications` u select i provera):

```ts
if (type === "NEW_MESSAGE" || type === "NEW_MATCH") {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true, emailNotifications: true },
  });
  if (user?.email && user.emailNotifications) {
    await sendNotificationEmail(
      user.email,
      escapeHtml(title),
      `<p>Zdravo ${escapeHtml(user.name)},</p><p>${escapeHtml(body)}</p>${link ? `<p><a href="${process.env.NEXT_PUBLIC_APP_URL}${encodeURI(link)}">Pogledaj</a></p>` : ""}`,
    );
  }
}
```

- [ ] **Step 2: Type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: PASS.

---

## Task 8: Finalna verifikacija + commit + push

- [ ] **Step 1: Full type-check**

```bash
cd /Users/private/bandmatch/apps/web && pnpm tsc --noEmit
```

Expected: exit 0.

- [ ] **Step 2: Verifikovati migraciju primenjena**

```bash
cd /Users/private/bandmatch/apps/web && ls prisma/migrations/ | tail -5
```

Expected: poslednji direktorijum uključuje `settings_fields` ili sličan naziv.

- [ ] **Step 3: Verifikovati sve fajlovi postoje**

```bash
cd /Users/private/bandmatch/apps/web && ls \
  emails/password-changed.tsx \
  emails/email-changed.tsx \
  emails/confirm-new-email.tsx \
  actions/settings.ts \
  components/ui/switch.tsx \
  components/ui/alert-dialog.tsx \
  "app/(app)/podesavanja/page.tsx" \
  "app/(app)/podesavanja/password-section.tsx" \
  "app/(app)/podesavanja/email-section.tsx" \
  "app/(app)/podesavanja/notifications-section.tsx" \
  "app/(app)/podesavanja/delete-section.tsx" \
  "app/(auth)/potvrdi-novi-email/[token]/page.tsx"
```

Expected: 12 fajlova listed.

- [ ] **Step 4: Grep provere**

```bash
cd /Users/private/bandmatch/apps/web && grep -c "emailNotifications" prisma/schema.prisma actions/notifications.ts actions/settings.ts
```

Expected: barem 1 match po fajlu.

```bash
cd /Users/private/bandmatch/apps/web && grep -n "pendingEmailToken" prisma/schema.prisma actions/settings.ts
```

Expected: match u obe.

- [ ] **Step 5: Stage & commit feature**

```bash
cd /Users/private/bandmatch && git add \
  apps/web/prisma \
  apps/web/emails \
  apps/web/actions/settings.ts \
  apps/web/actions/notifications.ts \
  apps/web/lib/validators.ts \
  apps/web/components/ui/switch.tsx \
  apps/web/components/ui/alert-dialog.tsx \
  "apps/web/app/(app)/podesavanja" \
  "apps/web/app/(auth)/potvrdi-novi-email" \
  apps/web/package.json \
  pnpm-lock.yaml
git status --short
```

- [ ] **Step 6: Feature commit**

```bash
cd /Users/private/bandmatch && git commit -m "$(cat <<'EOF'
feat(settings): /podesavanja stranica — password, email, notifikacije, brisanje naloga

- schema: dodata polja na User — pendingEmail, pendingEmailToken (unique), pendingEmailExpiry, emailNotifications (default true)
- actions/settings.ts: changePassword, requestEmailChange, verifyEmailChange, updateNotificationPreferences, deleteAccount (atomic transaction za sve povezane podatke)
- /podesavanja: server page + 4 klijent sekcije (password, email, notifications toggle, delete dialog)
- /potvrdi-novi-email/[token]: server ruta koja završava email change flow
- 3 nova email templatea: PasswordChanged, EmailChanged (na stari email kad se promeni), ConfirmNewEmail (link na novi email)
- notifications.ts: emailNotifications check pre slanja email-a (security emailovi nisu pogođeni)
- validators: changePasswordSchema, emailChangeSchema, deleteAccountSchema
- shadcn Switch + AlertDialog komponente dodate
EOF
)"
```

- [ ] **Step 7: Push feature + commit plan doc**

```bash
cd /Users/private/bandmatch && git push origin main
cd /Users/private/bandmatch && git add docs/superpowers/plans/2026-04-12-settings-page.md
git commit -m "docs: add settings page implementation plan"
git push origin main
```

---

## Self-Review Checklist

- [x] Schema migration kreirana (4 nova polja na User)
- [x] Migracija primenjena pre nego što se kodira protiv novih polja
- [x] `pendingEmailToken` je @unique (omogućava lookup po tokenu)
- [x] `emailNotifications` default true (postojeći korisnici dobijaju default)
- [x] changePassword: bcrypt compare + hash (rounds 12) + notify email
- [x] requestEmailChange: rate-limit, unique check, email na NOVU adresu
- [x] verifyEmailChange: race-check uniqueness, auto-verify, notify OLD email
- [x] deleteAccount: bcrypt re-auth, $transaction sa 12 deleteMany ops, signOut
- [x] Delete transaction briše sve 11 non-cascading relacija + user
- [x] OAuth-only korisnici ne vide password/delete sekcije (passwordHash === null)
- [x] NotificationsSection optimistic update sa rollback na greški
- [x] AlertDialog preventDefault na confirm button (async safety)
- [x] Transakcioni emailovi (verify, reset, password-changed) NISU blokirani emailNotifications flagom — samo notification emailovi (NEW_MESSAGE, NEW_MATCH)

---

## Follow-ups (van 1.5 scope-a)

Za Phase 6 / Stage 3:
1. **Session invalidation** — bumpovati `passwordChangedAt` polje na User, check u JWT callback-u; posle reset-a / change-a, stare JWT sesije su nevalidne
2. **Granularne notification preference** — per-type toggle (not urgent; trenutni single-boolean dovoljan za MVP)
3. **OAuth account unlink UI** — OAuth-only korisnici ne mogu da unlink-uju providera ili da dodaju password
4. **Username / display name change** — direktno preko profile edit-a, ne Settings
5. **2FA** — izvan MVP-a

---

*Created: 2026-04-12*
*Status: Spreman za izvršavanje*
