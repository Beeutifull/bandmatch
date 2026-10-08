"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { PUBLIC_USER_SELECT } from "@/lib/db-selects";
import { bandSchema } from "@/lib/validators";

type BandInput = z.input<typeof bandSchema>;

export async function createBand(data: BandInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Morate biti prijavljeni." };
  }

  const parsed = bandSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { genreIds, instrumentNeeds, ...bandData } = parsed.data;

  const band = await db.band.create({
    data: {
      ...bandData,
      createdById: session.user.id,
      members: {
        create: {
          userId: session.user.id,
          role: "ADMIN",
        },
      },
      genres: {
        create: genreIds.map((genreId) => ({ genreId })),
      },
      instrumentNeeds: {
        create: instrumentNeeds.map((need) => ({
          instrumentId: need.instrumentId,
          description: need.description,
          urgency: need.urgency,
        })),
      },
    },
  });

  revalidatePath("/bend");
  return { success: true, bandId: band.id };
}

export async function updateBand(bandId: string, data: BandInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Morate biti prijavljeni." };
  }

  const member = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });

  if (!member || member.role !== "ADMIN") {
    return { error: "Nemate dozvolu za izmenu ovog benda." };
  }

  const parsed = bandSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { genreIds, instrumentNeeds, ...bandData } = parsed.data;

  await db.$transaction([
    db.bandGenre.deleteMany({ where: { bandId } }),
    db.bandInstrumentNeed.deleteMany({ where: { bandId } }),
    db.band.update({
      where: { id: bandId },
      data: {
        ...bandData,
        genres: {
          create: genreIds.map((genreId) => ({ genreId })),
        },
        instrumentNeeds: {
          create: instrumentNeeds.map((need) => ({
            instrumentId: need.instrumentId,
            description: need.description,
            urgency: need.urgency,
          })),
        },
      },
    }),
  ]);

  revalidatePath("/bend");
  revalidatePath(`/bend/${bandId}`);
  return { success: true };
}

export async function deleteBand(bandId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Morate biti prijavljeni." };
  }

  const member = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });

  if (!member || member.role !== "ADMIN") {
    return { error: "Nemate dozvolu za brisanje ovog benda." };
  }

  await db.band.delete({ where: { id: bandId } });

  revalidatePath("/bend");
  return { success: true };
}

export async function removeMember(bandId: string, userId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Morate biti prijavljeni." };
  }

  if (userId === session.user.id) {
    return { error: "Ne možete ukloniti sebe. Koristite opciju napuštanja benda." };
  }

  const member = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });

  if (!member || member.role !== "ADMIN") {
    return { error: "Nemate dozvolu za uklanjanje članova." };
  }

  await db.bandMember.delete({
    where: { bandId_userId: { bandId, userId } },
  });

  revalidatePath("/bend");
  revalidatePath(`/bend/${bandId}`);
  return { success: true };
}

export async function getBand(bandId: string) {
  const band = await db.band.findUnique({
    where: { id: bandId },
    include: {
      genres: {
        include: { genre: true },
      },
      instrumentNeeds: {
        include: { instrument: true },
      },
      members: {
        include: {
          user: { select: PUBLIC_USER_SELECT },
          instrument: true,
        },
      },
      createdBy: { select: PUBLIC_USER_SELECT },
    },
  });

  return band;
}

export async function getMyBands() {
  const session = await auth();
  if (!session?.user?.id) return [];

  return db.band.findMany({
    where: {
      members: {
        some: { userId: session.user.id },
      },
    },
    include: {
      genres: {
        include: { genre: true },
      },
      members: {
        include: { user: { select: PUBLIC_USER_SELECT } },
      },
      _count: {
        select: {
          members: true,
          invites: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Bands in `city` (case-insensitive) that have at least one open instrument
 * need. If `userInstrumentIds` is provided, bands matching at least one of
 * those instruments are returned first.
 */
export async function getBandOpeningsInCity(
  city: string | undefined,
  userInstrumentIds: string[] = [],
  limit = 4,
) {
  if (typeof city !== "string" || !city.trim()) return [];
  limit = Math.min(20, Math.max(1, Number.isInteger(limit) ? limit : 4));
  const instrumentIds = Array.isArray(userInstrumentIds)
    ? userInstrumentIds.filter((id): id is string => typeof id === "string").slice(0, 20)
    : [];

  const bands = await db.band.findMany({
    where: {
      city: { contains: city.trim(), mode: "insensitive" as const },
      instrumentNeeds: { some: {} },
      members: { some: { role: "ADMIN", user: { bannedAt: null } } },
    },
    include: {
      genres: { include: { genre: true } },
      instrumentNeeds: { include: { instrument: true } },
      _count: { select: { members: true } },
    },
    take: limit * 3, // over-fetch so we can re-rank before slicing
  });

  const userSet = new Set(instrumentIds);
  const ranked = bands
    .map((b) => ({
      band: b,
      matchingNeeds: b.instrumentNeeds.filter((n) => userSet.has(n.instrumentId)).length,
    }))
    .sort((a, b) => b.matchingNeeds - a.matchingNeeds);

  return ranked.slice(0, limit);
}
