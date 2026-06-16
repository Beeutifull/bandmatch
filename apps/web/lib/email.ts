import type { ReactElement } from "react";
import { Resend } from "resend";

// From-adresa je env-driven da prelaz na verifikovan domen (npr.
// "BandMatch <noreply@send.tvojdomen.rs>") bude samo promena env-a, bez koda.
// Default je Resend sandbox sender koji šalje samo na vlasnika Resend naloga.
const FROM_ADDRESS = process.env.EMAIL_FROM ?? "BandMatch <onboarding@resend.dev>";

let resend: Resend | null = null;

function getResend(): Resend | null {
  if (!resend && process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

/**
 * U development-u ispisuje verify/reset link u konzolu servera, da test-nalozi
 * (npr. email+1@) mogu da se verifikuju bez pravog slanja (Resend sandbox šalje
 * samo na vlasnika naloga). U produkciji ne radi ništa.
 */
export function logDevEmailLink(label: string, url: string): void {
  if (process.env.NODE_ENV === "production") return;
  console.log(`\n🔗 [DEV email] ${label}\n   ${url}\n`);
}

export async function sendNotificationEmail(
  to: string,
  subject: string,
  html: string,
): Promise<void> {
  const client = getResend();
  if (!client) {
    console.error("[email] RESEND_API_KEY nije postavljen — email se ne šalje", { to, subject });
    return;
  }

  const result = await client.emails.send({
    from: FROM_ADDRESS,
    to,
    subject,
    html,
  });
  if (result.error) {
    console.error("[email] Resend greška (notification):", result.error, { to, subject });
  } else {
    console.log("[email] poslat (notification):", { to, subject, id: result.data?.id });
  }
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  react: ReactElement;
}): Promise<void> {
  const client = getResend();
  if (!client) {
    console.error("[email] RESEND_API_KEY nije postavljen — email se ne šalje", {
      to: params.to,
      subject: params.subject,
    });
    return;
  }

  const result = await client.emails.send({
    from: FROM_ADDRESS,
    to: params.to,
    subject: params.subject,
    react: params.react,
  });
  if (result.error) {
    console.error("[email] Resend greška:", result.error, {
      to: params.to,
      subject: params.subject,
    });
  } else {
    console.log("[email] poslat:", { to: params.to, subject: params.subject, id: result.data?.id });
  }
}

// Admin email helpers
import { db } from "./db";
import { AccountBanned } from "@/emails/account-banned";
import { AccountUnbanned } from "@/emails/account-unbanned";

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL ?? "support@bandmatch.app";

export async function sendBannedEmail(userId: string, reason: string): Promise<void> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true },
  });
  if (!user) return;
  await sendEmail({
    to: user.email,
    subject: "Tvoj BandMatch nalog je banovan",
    react: AccountBanned({ name: user.name, reason, supportEmail: SUPPORT_EMAIL }),
  });
}

export async function sendUnbannedEmail(userId: string): Promise<void> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true },
  });
  if (!user) return;
  await sendEmail({
    to: user.email,
    subject: "Tvoj BandMatch nalog je vraćen",
    react: AccountUnbanned({ name: user.name }),
  });
}
