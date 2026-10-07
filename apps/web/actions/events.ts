"use server";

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

  if (filters?.city) {
    where.city = { contains: filters.city, mode: "insensitive" };
  }

  if (filters?.type) {
    where.type = filters.type;
  }

  if (filters?.date) {
    const dateStart = new Date(filters.date);
    const dateEnd = new Date(filters.date);
    dateEnd.setDate(dateEnd.getDate() + 1);
    where.startsAt = { gte: dateStart, lt: dateEnd };
  }

  const events = await db.event.findMany({
    where,
    orderBy: { startsAt: "asc" },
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
        select: { id: true, name: true, image: true, bannedAt: true },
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
    select: { creatorId: true, title: true, cancelledAt: true, startsAt: true },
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
