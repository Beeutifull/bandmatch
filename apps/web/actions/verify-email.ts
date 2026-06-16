"use server";

import { VerifyEmail } from "@/emails/verify-email";
import { db } from "@/lib/db";
import { logDevEmailLink, sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { consumeToken, createToken, invalidateTokens, TOKEN_TYPES } from "@/lib/tokens";

const VERIFY_EXPIRY_MINUTES = 24 * 60;

export type VerifyResult = { status: "success"; email: string } | { status: "invalid" };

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
    logDevEmailLink(`verifikacija (resend) → ${normalized}`, verifyUrl);

    await sendEmail({
      to: normalized,
      subject: "Potvrdi email za BandMatch",
      react: VerifyEmail({ name: user.name, verifyUrl }),
    });
  }

  return { success: true };
}
