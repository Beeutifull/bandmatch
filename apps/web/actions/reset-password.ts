"use server";

import bcrypt from "bcryptjs";
import { PasswordReset } from "@/emails/password-reset";
import { db } from "@/lib/db";
import { logDevEmailLink, sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/security-events";
import { disconnectUserSockets } from "@/lib/socket";
import { consumeToken, createToken, invalidateTokens, TOKEN_TYPES } from "@/lib/tokens";
import { resetPasswordSchema } from "@/lib/validators";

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
  if (user?.passwordHash && user.name) {
    await invalidateTokens(TOKEN_TYPES.RESET_PASSWORD, normalized);
    const token = await createToken(TOKEN_TYPES.RESET_PASSWORD, normalized, RESET_EXPIRY_MINUTES);
    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL}/nova-lozinka/${token}`;
    logDevEmailLink(`reset lozinke → ${normalized}`, resetUrl);

    try {
      await sendEmail({
        to: normalized,
        subject: "Resetovanje lozinke za BandMatch",
        react: PasswordReset({ name: user.name, resetUrl }),
      });
    } catch (_err) {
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
  // tokenVersion++ invalidira SVE postojeće JWT sesije — reset lozinke mora da izbaci
  // eventualno otetu/staru sesiju (JWT callback proverava tokenVersion).
  const updated = await db.user.update({
    where: { email },
    data: {
      passwordHash,
      emailVerified: new Date(),
      tokenVersion: { increment: 1 },
    },
  });

  disconnectUserSockets(updated.id);
  await logSecurityEvent({ userId: updated.id, type: "PASSWORD_RESET" });

  return { success: true };
}
