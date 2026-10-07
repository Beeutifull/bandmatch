"use server";

import { revalidatePath } from "next/cache";
import { logAdminAction, notifyReporter, requireSuperAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export async function resolveReport(input: { reportId: string; note?: string }) {
  const admin = await requireSuperAdmin();

  await db.$transaction(async (tx) => {
    await tx.report.update({
      where: { id: input.reportId },
      data: { status: "RESOLVED", resolvedAt: new Date() },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "RESOLVE_REPORT",
      target: { type: "report", id: input.reportId },
      reason: input.note,
      tx,
    });
  });

  await notifyReporter(input.reportId);
  revalidatePath("/admin/prijave");
}

export async function dismissReport(input: { reportId: string; note?: string }) {
  const admin = await requireSuperAdmin();

  await db.$transaction(async (tx) => {
    await tx.report.update({
      where: { id: input.reportId },
      data: { status: "DISMISSED", resolvedAt: new Date() },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "DISMISS_REPORT",
      target: { type: "report", id: input.reportId },
      reason: input.note,
      tx,
    });
  });

  await notifyReporter(input.reportId);
  revalidatePath("/admin/prijave");
}

export async function markReportReviewed(input: { reportId: string }) {
  const admin = await requireSuperAdmin();

  await db.$transaction(async (tx) => {
    await tx.report.update({
      where: { id: input.reportId },
      data: { status: "REVIEWED" },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "MARK_REVIEWED",
      target: { type: "report", id: input.reportId },
      tx,
    });
  });

  // markReviewed NE šalje notif — to je samo "video sam, vraćam se kasnije"
  revalidatePath("/admin/prijave");
}
