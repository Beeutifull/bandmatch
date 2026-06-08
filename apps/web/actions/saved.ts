"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function toggleSave(savedId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  if (session.user.id === savedId) {
    throw new Error("Ne možeš sačuvati sopstveni profil");
  }

  const existing = await db.savedProfile.findUnique({
    where: {
      saverId_savedId: { saverId: session.user.id, savedId },
    },
  });

  if (existing) {
    await db.savedProfile.delete({
      where: { saverId_savedId: { saverId: session.user.id, savedId } },
    });
  } else {
    await db.savedProfile.create({
      data: { saverId: session.user.id, savedId },
    });
  }

  revalidatePath("/sacuvano");
  return { saved: !existing };
}

export async function getSavedProfiles() {
  const session = await auth();
  if (!session?.user) return [];

  return db.savedProfile.findMany({
    where: { saverId: session.user.id, saved: { bannedAt: null } },
    include: {
      saved: {
        include: {
          musicianProfile: {
            include: {
              instruments: { include: { instrument: true } },
              genres: { include: { genre: true } },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function isProfileSaved(savedId: string) {
  const session = await auth();
  if (!session?.user) return false;

  const saved = await db.savedProfile.findUnique({
    where: { saverId_savedId: { saverId: session.user.id, savedId } },
  });

  return !!saved;
}
