"use server";

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { registerSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rate-limit";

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

  const existing = await db.user.findUnique({
    where: { email: result.data.email },
  });

  if (existing) {
    return { error: "Email je već registrovan" };
  }

  const passwordHash = await bcrypt.hash(result.data.password, 12);

  await db.user.create({
    data: {
      name: result.data.name,
      email: result.data.email,
      passwordHash,
    },
  });

  // Don't signIn here — client will call signIn from next-auth/react
  // so SessionProvider updates immediately
  return { success: true, email: result.data.email };
}
