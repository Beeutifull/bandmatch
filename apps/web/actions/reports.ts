"use server";

import type { ReportTargetType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { reportSchema } from "@/lib/validators";

export async function createReport(input: {
  reportedId: string;
  reason: string;
  details?: string;
  targetType?: ReportTargetType;
  targetId?: string;
}) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = reportSchema.parse({
    reportedId: input.reportedId,
    reason: input.reason,
    details: input.details,
  });

  if (parsed.reportedId === session.user.id) {
    return { error: "Ne možeš prijaviti sebe" };
  }

  // Bez ograničenja jedan nalog može da zatrpa red prijava.
  const { success } = rateLimit(`report:${session.user.id}`, 10, 60 * 60 * 1000);
  if (!success) return { error: "Previše prijava. Pokušaj ponovo kasnije." };

  const targetType: ReportTargetType = input.targetType ?? "USER";
  if (!TARGET_TYPES.includes(targetType)) throw new Error("Nevažeća prijava");
  const targetId = input.targetId ?? parsed.reportedId;
  if (typeof targetId !== "string" || targetId.length > 64) throw new Error("Nevažeća prijava");

  // Sadržaj mora da pripada prijavljenom korisniku. Inače napadač prijavi
  // žrtvu uz SVOJ sadržaj, admin vidi taj sadržaj i banuje žrtvu.
  const owner = await targetOwnerId(targetType, targetId);
  if (!owner || owner !== parsed.reportedId) throw new Error("Nevažeća prijava");

  const existing = await db.report.findFirst({
    where: {
      reporterId: session.user.id,
      reportedId: parsed.reportedId,
      targetType,
      targetId,
      status: "PENDING",
    },
  });

  if (existing) {
    return { error: "Već si prijavio ovog korisnika" };
  }

  await db.report.create({
    data: {
      reporterId: session.user.id,
      reportedId: parsed.reportedId,
      reason: parsed.reason,
      details: parsed.details,
      targetType,
      targetId,
    },
  });
  return { ok: true as const };
}

const TARGET_TYPES: ReportTargetType[] = ["USER", "MEDIA", "REVIEW", "EVENT"];

/** Vlasnik prijavljenog sadržaja, ili null ako sadržaj ne postoji. */
async function targetOwnerId(type: ReportTargetType, id: string): Promise<string | null> {
  switch (type) {
    case "USER": {
      const u = await db.user.findUnique({ where: { id }, select: { id: true } });
      return u?.id ?? null;
    }
    case "MEDIA": {
      const m = await db.media.findUnique({ where: { id }, select: { userId: true } });
      return m?.userId ?? null;
    }
    case "REVIEW": {
      // Za recenziju je "autor" onaj ko ju je napisao.
      const r = await db.review.findUnique({ where: { id }, select: { reviewerId: true } });
      return r?.reviewerId ?? null;
    }
    case "EVENT": {
      const e = await db.event.findUnique({ where: { id }, select: { creatorId: true } });
      return e?.creatorId ?? null;
    }
    default:
      return null;
  }
}
