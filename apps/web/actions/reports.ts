"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { reportSchema } from "@/lib/validators";
import type { ReportTargetType } from "@prisma/client";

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
    throw new Error("Ne možeš prijaviti sebe");
  }

  const targetType = input.targetType ?? "USER";
  const targetId = input.targetId ?? parsed.reportedId;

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
    throw new Error("Već si prijavio ovog korisnika");
  }

  return db.report.create({
    data: {
      reporterId: session.user.id,
      reportedId: parsed.reportedId,
      reason: parsed.reason,
      details: parsed.details,
      targetType,
      targetId,
    },
  });
}
