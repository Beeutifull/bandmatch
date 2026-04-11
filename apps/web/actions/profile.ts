"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { musicianProfileSchema, bandProfileSchema } from "@/lib/validators";

export async function upsertMusicianProfile(data: unknown) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const result = musicianProfileSchema.safeParse(data);
  if (!result.success) {
    console.error("Validation errors:", JSON.stringify(result.error.issues, null, 2));
    return { error: result.error.issues.map((i) => i.message).join(", ") };
  }
  const parsed = result.data;
  const { instrumentIds, genreIds, ...profileData } = parsed;

  try {
    const profile = await db.musicianProfile.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        ...profileData,
        instruments: {
          create: instrumentIds.map((i) => ({
            instrumentId: i.instrumentId,
            skillLevel: i.skillLevel,
            isPrimary: i.isPrimary,
          })),
        },
        genres: {
          create: genreIds.map((id) => ({ genreId: id })),
        },
      },
      update: {
        ...profileData,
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

    await db.user.update({
      where: { id: session.user.id },
      data: { type: "MUSICIAN" },
    });

    revalidatePath("/profil");
    revalidatePath("/dashboard");
    return { success: true, profileId: session.user.id };
  } catch (error) {
    console.error("Prisma upsert error:", error);
    return { error: `Greška pri čuvanju: ${error instanceof Error ? error.message : "Nepoznata greška"}` };
  }
}

export async function upsertBandProfile(data: unknown) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = bandProfileSchema.parse(data);
  const { genreIds, instrumentNeeds, ...profileData } = parsed;

  const profile = await db.bandProfile.upsert({
    where: { userId: session.user.id },
    create: {
      userId: session.user.id,
      ...profileData,
      genres: {
        create: genreIds.map((id) => ({ genreId: id })),
      },
      instrumentNeeds: {
        create: instrumentNeeds.map((n) => ({
          instrumentId: n.instrumentId,
          description: n.description,
          urgency: n.urgency,
        })),
      },
    },
    update: {
      ...profileData,
      genres: {
        deleteMany: {},
        create: genreIds.map((id) => ({ genreId: id })),
      },
      instrumentNeeds: {
        deleteMany: {},
        create: instrumentNeeds.map((n) => ({
          instrumentId: n.instrumentId,
          description: n.description,
          urgency: n.urgency,
        })),
      },
    },
  });

  await db.user.update({
    where: { id: session.user.id },
    data: { type: "BAND" },
  });

  revalidatePath("/profil");
  revalidatePath("/dashboard");
  return { success: true, profileId: profile.id };
}

export async function getGenres() {
  return db.genre.findMany({ orderBy: { name: "asc" } });
}

export async function getInstruments() {
  return db.instrument.findMany({ orderBy: { category: "asc" } });
}

export async function getMyProfile() {
  const session = await auth();
  if (!session?.user) return null;

  return db.user.findUnique({
    where: { id: session.user.id },
    include: {
      musicianProfile: {
        include: { instruments: true, genres: true },
      },
      bandProfile: {
        include: { genres: true, instrumentNeeds: true },
      },
      media: { orderBy: { sortOrder: "asc" } },
    },
  });
}

export async function getPublicProfile(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      musicianProfile: {
        include: {
          instruments: { include: { instrument: true } },
          genres: { include: { genre: true } },
        },
      },
      bandProfile: {
        include: {
          genres: { include: { genre: true } },
          instrumentNeeds: { include: { instrument: true } },
        },
      },
      media: { orderBy: { sortOrder: "asc" } },
      reviewsReceived: {
        include: { reviewer: { select: { id: true, name: true, image: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
      schoolVerification: {
        include: { school: true },
      },
    },
  });

  if (!user) return null;

  await db.user.update({
    where: { id: userId },
    data: { lastActiveAt: new Date() },
  });

  return user;
}
