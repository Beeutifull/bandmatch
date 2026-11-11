"use server";

import { EventType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createNotification } from "@/lib/notifications";
import { eventSchema } from "@/lib/validators";

type EventInput = z.input<typeof eventSchema>;

export async function createEvent(data: EventInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Morate biti prijavljeni." };
  }

  const parsed = eventSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const event = await db.event.create({
    data: {
      ...parsed.data,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
      creatorId: session.user.id,
      rsvps: {
        create: {
          userId: session.user.id,
          status: "GOING",
        },
      },
    },
  });

  revalidatePath("/dogadjaji");
  return { success: true, eventId: event.id };
}

export async function getEvents(filters?: { city?: string; type?: string; date?: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {
    startsAt: { gte: new Date() },
    cancelledAt: null,
    creator: { bannedAt: null },
  };

  // Javna server akcija: filteri dolaze od klijenta, pa se proveravaju ovde.
  // Nepoznat tip ili neispravan datum se ignoriše umesto da obori upit (500).
  const city = typeof filters?.city === "string" ? filters.city.trim().slice(0, 80) : "";
  if (city) {
    where.city = { contains: city, mode: "insensitive" };
  }

  if (typeof filters?.type === "string" && Object.hasOwn(EventType, filters.type)) {
    where.type = filters.type;
  }

  const dateStart = typeof filters?.date === "string" ? new Date(filters.date) : null;
  if (dateStart && !Number.isNaN(dateStart.getTime())) {
    const dateEnd = new Date(dateStart);
    dateEnd.setDate(dateEnd.getDate() + 1);
    where.startsAt = { gte: dateStart, lt: dateEnd };
  }

  const events = await db.event.findMany({
    where,
    orderBy: { startsAt: "asc" },
    take: 100,
    include: {
      creator: {
        select: { id: true, name: true, image: true },
      },
      _count: {
        select: { rsvps: { where: { status: "GOING" } } },
      },
    },
  });

  return events;
}

export async function getEventById(id: string) {
  const event = await db.event.findUnique({
    where: { id },
    include: {
      creator: {
        select: {
          id: true,
          name: true,
          image: true,
          bannedAt: true,
          // Događaj koji objavi osoblje škole prikazuje školu kao organizatora.
          staffSchool: { select: { name: true, slug: true } },
        },
      },
      rsvps: {
        include: {
          user: {
            select: { id: true, name: true, image: true },
          },
        },
      },
    },
  });

  // Ne prikazuj događaje banovanih korisnika (konzistentno sa listom getEvents).
  if (event?.creator.bannedAt) return null;

  return event;
}

export async function toggleRSVP(eventId: string, status: "GOING" | "INTERESTED" | "NOT_GOING") {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Morate biti prijavljeni." };
  }
  // Tip iz TypeScript-a ne važi u runtime-u: akciju može pozvati bilo ko.
  if (!["GOING", "INTERESTED", "NOT_GOING"].includes(status)) {
    return { error: "Nevažeći status." };
  }

  const event = await db.event.findUnique({
    where: { id: eventId },
    select: {
      creatorId: true,
      title: true,
      cancelledAt: true,
      startsAt: true,
      maxAttendees: true,
    },
  });
  if (!event) {
    return { error: "Događaj nije pronađen." };
  }
  if (event.cancelledAt) {
    return { error: "Događaj je otkazan." };
  }
  if (event.startsAt.getTime() < Date.now()) {
    return { error: "Događaj je već prošao." };
  }
  // Ograničen broj mesta: „Dolazim" ne prolazi kad su mesta popunjena
  // (korisnik koji već dolazi se ne broji protiv samog sebe).
  if (status === "GOING" && event.maxAttendees) {
    const going = await db.eventRSVP.count({
      where: { eventId, status: "GOING", userId: { not: session.user.id } },
    });
    if (going >= event.maxAttendees) {
      return { error: "Sva mesta su popunjena." };
    }
  }

  await db.eventRSVP.upsert({
    where: {
      eventId_userId: {
        eventId,
        userId: session.user.id,
      },
    },
    update: { status },
    create: {
      eventId,
      userId: session.user.id,
      status,
    },
  });

  if (status !== "NOT_GOING") {
    if (event.creatorId !== session.user.id) {
      const userName =
        (
          await db.user.findUnique({
            where: { id: session.user.id },
            select: { name: true },
          })
        )?.name || "Korisnik";

      await createNotification(
        event.creatorId,
        "EVENT_REMINDER",
        `${userName} ${status === "GOING" ? "dolazi" : "je zainteresovan"}`,
        `Za događaj: ${event.title}`,
        `/dogadjaji/${eventId}`,
      );
    }
  }

  revalidatePath(`/dogadjaji/${eventId}`);
  revalidatePath("/dogadjaji");
  return { success: true };
}

export async function deleteEvent(eventId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Morate biti prijavljeni." };
  }

  const event = await db.event.findUnique({
    where: { id: eventId },
    select: { creatorId: true },
  });

  if (!event) {
    return { error: "Događaj nije pronađen." };
  }

  if (event.creatorId !== session.user.id) {
    return { error: "Samo kreator može obrisati događaj." };
  }

  await db.eventRSVP.deleteMany({ where: { eventId } });
  await db.event.delete({ where: { id: eventId } });

  revalidatePath("/dogadjaji");
  return { success: true };
}

/**
 * Events starting within the next `daysAhead` days, optionally filtered by
 * city (case-insensitive substring match). Returns up to `limit` events with
 * creator + GOING rsvp count included.
 */
export async function getUpcomingEventsInCity(city: string | undefined, daysAhead = 7, limit = 4) {
  // Klijent može da pozove akciju sa bilo kojim brojevima: ograniči ih.
  daysAhead = clampInt(daysAhead, 1, 60, 7);
  limit = clampInt(limit, 1, 20, 4);
  if (typeof city !== "string") city = undefined;
  const now = new Date();
  const until = new Date(now);
  until.setDate(until.getDate() + daysAhead);

  return db.event.findMany({
    where: {
      startsAt: { gte: now, lt: until },
      cancelledAt: null,
      creator: { bannedAt: null },
      ...(city?.trim() ? { city: { contains: city.trim(), mode: "insensitive" as const } } : {}),
    },
    orderBy: { startsAt: "asc" },
    take: limit,
    include: {
      creator: { select: { id: true, name: true, image: true } },
      _count: { select: { rsvps: { where: { status: "GOING" } } } },
    },
  });
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" && Number.isFinite(value) ? Math.trunc(value) : fallback;
  return Math.min(max, Math.max(min, n));
}
