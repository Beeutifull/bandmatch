"use server";

import bcrypt from "bcryptjs";
import { VerifyEmail } from "@/emails/verify-email";
import { db } from "@/lib/db";
import { logDevEmailLink, sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { createToken, invalidateTokens, TOKEN_TYPES } from "@/lib/tokens";
import { registerSchema } from "@/lib/validators";

const VERIFY_EXPIRY_MINUTES = 24 * 60;

export async function register(formData: FormData) {
  const raw = {
    name: formData.get("name") as string,
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const email = (raw.email ?? "").trim().toLowerCase();

  const { success } = rateLimit(`register:${email}`, 5, 15 * 60 * 1000);
  if (!success) return { error: "Previše pokušaja. Sačekajte 15 minuta." };

  const result = registerSchema.safeParse(raw);
  if (!result.success) {
    return { error: result.error.issues[0].message };
  }

  // email already normalized above — use it for all DB operations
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
    logDevEmailLink(`verifikacija → ${email}`, verifyUrl);

    await sendEmail({
      to: email,
      subject: "Potvrdi email za BandMatch",
      react: VerifyEmail({ name: user.name ?? "muzičaru", verifyUrl }),
    });
  } catch (err) {
    console.error("[register] verify email send failed:", err);
    // User je kreiran, ali email nije stigao. Flow nastavlja — user može resend sa /proveri-email.
  }

  return { success: true, email, requiresVerification: true };
}
