"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { reportSchema } from "@/lib/validators";

export async function createReport(data: unknown) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = reportSchema.parse(data);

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

  return db.report.create({
    data: {
      reporterId: session.user.id,
      reportedId: parsed.reportedId,
      reason: parsed.reason,
      details: parsed.details,
    },
  });
}
