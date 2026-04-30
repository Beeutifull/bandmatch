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

  // Parse input using validator if it's the old format (backward compatibility)
  let parsed = input as any;
  if (typeof input === "object" && !("targetType" in input)) {
    parsed = reportSchema.parse(input);
  }

  if (parsed.reportedId === session.user.id) {
    throw new Error("Ne možeš prijaviti sebe");
  }

  // Prevent duplicate pending reports
  const existing = await db.report.findFirst({
    where: {
      reporterId: session.user.id,
      reportedId: parsed.reportedId,
      status: "PENDING",
    },
  });

  if (existing) {
    throw new Error("Već si prijavio ovog korisnika");
  }

  // Default to USER target type
  const targetType = parsed.targetType ?? "USER";
  const targetId = parsed.targetId ?? parsed.reportedId;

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
