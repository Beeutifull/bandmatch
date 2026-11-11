"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { PUBLIC_USER_SELECT } from "@/lib/db-selects";
import { createNotification } from "@/lib/notifications";

export async function sendBandInvite(bandId: string, invitedUserId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Morate biti prijavljeni." };
  }

  const member = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: session.user.id } },
  });

  if (!member || member.role !== "ADMIN") {
    return { error: "Nemate dozvolu za slanje pozivnica." };
  }

  const existingMember = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId, userId: invitedUserId } },
  });

  if (existingMember) {
    return { error: "Korisnik je već član benda." };
  }

  const existingInvite = await db.bandInvite.findFirst({
    where: {
      bandId,
      invitedUserId,
      status: "PENDING",
    },
  });

  if (existingInvite) {
    return { error: "Pozivnica je već poslata ovom korisniku." };
  }

  const band = await db.band.findUnique({
    where: { id: bandId },
    select: { name: true },
  });

  const invite = await db.bandInvite.create({
    data: {
      bandId,
      invitedUserId,
      invitedById: session.user.id,
    },
  });

  await createNotification(
    invitedUserId,
    "BAND_INVITE",
    "Pozivnica za bend",
    `Pozvani ste da se pridružite bendu "${band?.name}".`,
    // Na stranu sa pozivnicama: tamo su dugmad „Prihvati" i „Odbij".
    "/bend/pozivnice",
  );

  revalidatePath("/bend");
  return { success: true, inviteId: invite.id };
}

export async function respondToInvite(inviteId: string, accept: boolean, instrumentId?: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Morate biti prijavljeni." };
  }

  const invite = await db.bandInvite.findUnique({
    where: { id: inviteId },
    include: {
      band: { select: { name: true } },
      invitedUser: { select: { name: true } },
    },
  });

  if (!invite || invite.invitedUserId !== session.user.id) {
    return { error: "Pozivnica nije pronađena." };
  }

  if (invite.status !== "PENDING") {
    return { error: "Na ovu pozivnicu je već odgovoreno." };
  }

  if (accept && !instrumentId) {
    return { error: "Izaberite instrument koji svirate u bendu." };
  }

  // Validacija da prosleđeni instrument zaista postoji (sprečava FK 500 na falsifikovan ID).
  if (accept && instrumentId) {
    const instrument = await db.instrument.findUnique({
      where: { id: instrumentId },
      select: { id: true },
    });
    if (!instrument) {
      return { error: "Izabrani instrument ne postoji." };
    }
  }

  // Već je član? (npr. dupli klik / race) — vrati čistu poruku umesto 500.
  const alreadyMember = await db.bandMember.findUnique({
    where: { bandId_userId: { bandId: invite.bandId, userId: session.user.id } },
    select: { bandId: true },
  });
  if (alreadyMember) {
    await db.bandInvite.update({
      where: { id: inviteId },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    });
    return { error: "Već si član ovog benda." };
  }

  if (accept) {
    try {
      await db.$transaction([
        db.bandMember.create({
          data: {
            bandId: invite.bandId,
            userId: session.user.id,
            role: "MEMBER",
            instrumentId,
          },
        }),
        db.bandInvite.update({
          where: { id: inviteId },
          data: { status: "ACCEPTED", respondedAt: new Date() },
        }),
      ]);
    } catch (_err) {
      // Unique/FK race (npr. paralelni prihvat) — idempotentna poruka, bez 500.
      return { error: "Pridruživanje nije uspelo. Osveži stranicu i pokušaj ponovo." };
    }

    // Best-effort — član je već upisan; notifikacija ne sme da sruši uspešno pridruživanje
    // (npr. ako je pozivač u međuvremenu obrisao nalog → FK greška).
    try {
      await createNotification(
        invite.invitedById,
        "BAND_ACCEPTED",
        "Pozivnica prihvaćena",
        `${invite.invitedUser?.name} je prihvatio/la pozivnicu za bend "${invite.band.name}".`,
        `/bend/${invite.bandId}`,
      );
    } catch (err) {
      console.error("[band-accepted-notif]", err);
    }
  } else {
    await db.bandInvite.update({
      where: { id: inviteId },
      data: { status: "DECLINED", respondedAt: new Date() },
    });
  }

  revalidatePath("/bend");
  revalidatePath(`/bend/${invite.bandId}`);
  return { success: true };
}

export async function getPendingInvites() {
  const session = await auth();
  if (!session?.user?.id) return [];

  return db.bandInvite.findMany({
    where: {
      invitedUserId: session.user.id,
      status: "PENDING",
    },
    include: {
      band: {
        include: {
          genres: {
            include: { genre: true },
          },
          members: {
            include: { user: { select: PUBLIC_USER_SELECT } },
          },
        },
      },
      invitedBy: { select: PUBLIC_USER_SELECT },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAdminBands() {
  const session = await auth();
  if (!session?.user?.id) return [];

  return db.band.findMany({
    where: {
      members: {
        some: {
          userId: session.user.id,
          role: "ADMIN",
        },
      },
    },
    select: {
      id: true,
      name: true,
    },
    orderBy: { name: "asc" },
  });
}
