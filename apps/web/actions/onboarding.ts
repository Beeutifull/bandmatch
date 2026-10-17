"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  stepAboutSchema,
  stepCollabSchema,
  stepMediaSchema,
  stepMusicSchema,
  type StepNumber,
} from "@/lib/onboarding";

type ActionResult = { success: true } | { error: string };

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user.id;
}

export async function saveOnboardingStep(step: StepNumber, data: unknown): Promise<ActionResult> {
  const userId = await requireUserId();

  try {
    if (step === 1) {
      const parsed = stepAboutSchema.safeParse(data);
      if (!parsed.success) {
        return { error: parsed.error.issues.map((i) => i.message).join(", ") };
      }
      const { birthYear, gender, ...profileFields } = parsed.data;
      await db.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { birthYear: birthYear ?? null, gender: gender ?? null },
        });
        await tx.musicianProfile.upsert({
          where: { userId },
          create: {
            userId,
            ...profileFields,
            bio: profileFields.bio,
            experienceLevel: "BEGINNER",
            lookingFor: [],
            availableDays: [],
          },
          update: profileFields,
        });
      });
    } else if (step === 2) {
      const parsed = stepMusicSchema.safeParse(data);
      if (!parsed.success) {
        return { error: parsed.error.issues.map((i) => i.message).join(", ") };
      }
      const { instrumentIds, genreIds, experienceLevel } = parsed.data;
      await db.musicianProfile.update({
        where: { userId },
        data: {
          experienceLevel,
          instruments: {
            deleteMany: {},
            create: instrumentIds.map((i) => ({
              instrumentId: i.instrumentId,
              skillLevel: i.skillLevel,
              isPrimary: i.isPrimary,
            })),
          },
          genres: {
            deleteMany: {},
            create: genreIds.map((id) => ({ genreId: id })),
          },
        },
      });
    } else if (step === 3) {
      const parsed = stepCollabSchema.safeParse(data);
      if (!parsed.success) {
        return { error: parsed.error.issues.map((i) => i.message).join(", ") };
      }
      await db.musicianProfile.update({
        where: { userId },
        data: parsed.data,
      });
    } else if (step === 4) {
      const parsed = stepMediaSchema.safeParse(data);
      if (!parsed.success) {
        return { error: parsed.error.issues.map((i) => i.message).join(", ") };
      }
      await db.musicianProfile.update({
        where: { userId },
        data: parsed.data,
      });
    }

    revalidatePath("/onboarding");
    return { success: true };
  } catch (err) {
    console.error("[onboarding] saveStep error:", err);
    // Poruka greške (npr. Prisma) ne ide klijentu: otkriva internu strukturu baze.
    return { error: "Greška pri čuvanju. Pokušaj ponovo." };
  }
}

export async function completeOnboarding(): Promise<ActionResult> {
  const userId = await requireUserId();

  try {
    const profile = await db.musicianProfile.findUnique({
      where: { userId },
      include: { instruments: true, genres: true },
    });

    if (!profile) return { error: "Profil nije pronađen — popuni sve korake." };
    if (!profile.city || profile.bio.length < 30) {
      return { error: "Popuni korak 1 (O tebi)." };
    }
    if (
      !profile.experienceLevel ||
      profile.instruments.length === 0 ||
      profile.genres.length === 0
    ) {
      return { error: "Popuni korak 2 (Muzika)." };
    }
    if (profile.lookingFor.length === 0) {
      return { error: "Popuni korak 3 (Saradnja)." };
    }

    await db.musicianProfile.update({
      where: { userId },
      data: { onboardingCompletedAt: new Date() },
    });

    revalidatePath("/dashboard");
    revalidatePath("/onboarding");
    return { success: true };
  } catch (err) {
    console.error("[onboarding] complete error:", err);
    return { error: "Greška pri završavanju. Pokušaj ponovo." };
  }
}
