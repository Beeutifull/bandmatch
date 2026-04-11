"use server";

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { registerSchema, loginSchema } from "@/lib/validators";
import { signIn } from "@/lib/auth";

export async function register(formData: FormData) {
  const raw = {
    name: formData.get("name") as string,
    email: formData.get("email") as string,
    password: formData.get("password") as string,
    type: formData.get("type") as string,
  };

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
      type: result.data.type as "MUSICIAN" | "BAND",
    },
  });

  await signIn("credentials", {
    email: result.data.email,
    password: result.data.password,
    redirectTo: "/dashboard",
  });
}

export async function login(formData: FormData) {
  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  const result = loginSchema.safeParse(raw);
  if (!result.success) {
    return { error: result.error.issues[0].message };
  }

  try {
    await signIn("credentials", {
      email: result.data.email,
      password: result.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if ((error as Error).message?.includes("NEXT_REDIRECT")) throw error;
    return { error: "Pogrešan email ili lozinka" };
  }
}
