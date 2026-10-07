"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdminAction, notifyReporter, requireSuperAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

const reasonSchema = z
  .string()
  .min(5, "Razlog mora imati najmanje 5 karaktera")
  .max(2000, "Razlog ne sme biti duži od 2000 karaktera");

function parseReason(raw: string): string {
  const result = reasonSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(result.error.issues[0]?.message ?? "Neispravan razlog");
  }
  return result.data;
}

async function notifyOwner(userId: string, what: string, reason: string) {
  await db.notification.create({
    data: {
      userId,
      type: "CONTENT_HIDDEN",
      title: "Sadržaj sakriven",
      body: `Tvoja ${what} je sakrivena od strane administracije. Razlog: ${reason}.`,
    },
  });
}

async function maybeResolveReport(reportId: string | undefined) {
  if (!reportId) return;
  await db.report.update({
    where: { id: reportId },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });
}

// === MEDIA ===

export async function hideMedia(input: { mediaId: string; reason: string; reportId?: string }) {
  const admin = await requireSuperAdmin();
  const reason = parseReason(input.reason);

  const media = await db.media.update({
    where: { id: input.mediaId },
    data: { hiddenAt: new Date(), hiddenById: admin.id, hiddenReason: reason },
    select: { userId: true, type: true },
  });

  await notifyOwner(media.userId, media.type === "IMAGE" ? "slika" : "audio/video", reason);
  await logAdminAction({
    actorId: admin.id,
    action: "HIDE_MEDIA",
    target: { type: "media", id: input.mediaId },
    reason,
    metadata: input.reportId ? { reportId: input.reportId } : undefined,
  });
  await maybeResolveReport(input.reportId);
  if (input.reportId) {
    await notifyReporter(input.reportId);
  }

  revalidatePath("/admin/prijave");
  revalidatePath(`/profil/${media.userId}`);
}

export async function unhideMedia(input: { mediaId: string }) {
  const admin = await requireSuperAdmin();
  const media = await db.media.update({
    where: { id: input.mediaId },
    data: { hiddenAt: null, hiddenById: null, hiddenReason: null },
    select: { userId: true },
  });
  await logAdminAction({
    actorId: admin.id,
    action: "UNHIDE_MEDIA",
    target: { type: "media", id: input.mediaId },
  });
  revalidatePath(`/profil/${media.userId}`);
}

// === REVIEW ===

export async function hideReview(input: { reviewId: string; reason: string; reportId?: string }) {
  const admin = await requireSuperAdmin();
  const reason = parseReason(input.reason);

  const review = await db.review.update({
    where: { id: input.reviewId },
    data: { hiddenAt: new Date(), hiddenById: admin.id, hiddenReason: reason },
    select: { reviewerId: true, reviewedId: true },
  });

  await notifyOwner(review.reviewerId, "recenzija", reason);
  await logAdminAction({
    actorId: admin.id,
    action: "HIDE_REVIEW",
    target: { type: "review", id: input.reviewId },
    reason,
    metadata: input.reportId ? { reportId: input.reportId } : undefined,
  });
  await maybeResolveReport(input.reportId);
  if (input.reportId) {
    await notifyReporter(input.reportId);
  }

  revalidatePath("/admin/prijave");
  revalidatePath(`/profil/${review.reviewedId}`);
}

export async function unhideReview(input: { reviewId: string }) {
  const admin = await requireSuperAdmin();
  const review = await db.review.update({
    where: { id: input.reviewId },
    data: { hiddenAt: null, hiddenById: null, hiddenReason: null },
    select: { reviewedId: true },
  });
  await logAdminAction({
    actorId: admin.id,
    action: "UNHIDE_REVIEW",
    target: { type: "review", id: input.reviewId },
  });
  revalidatePath(`/profil/${review.reviewedId}`);
}

// === EVENT ===

export async function cancelEvent(input: { eventId: string; reason: string; reportId?: string }) {
  const admin = await requireSuperAdmin();
  const reason = parseReason(input.reason);

  const event = await db.event.update({
    where: { id: input.eventId },
    data: { cancelledAt: new Date(), cancelledById: admin.id, cancelledReason: reason },
    select: { creatorId: true, title: true },
  });

  await notifyOwner(event.creatorId, `događaj „${event.title}"`, reason);
  await logAdminAction({
    actorId: admin.id,
    action: "CANCEL_EVENT",
    target: { type: "event", id: input.eventId },
    reason,
    metadata: input.reportId ? { reportId: input.reportId } : undefined,
  });
  await maybeResolveReport(input.reportId);
  if (input.reportId) {
    await notifyReporter(input.reportId);
  }

  revalidatePath("/admin/prijave");
  revalidatePath("/dogadjaji");
  revalidatePath(`/dogadjaji/${input.eventId}`);
}

export async function restoreEvent(input: { eventId: string }) {
  const admin = await requireSuperAdmin();
  await db.event.update({
    where: { id: input.eventId },
    data: { cancelledAt: null, cancelledById: null, cancelledReason: null },
  });
  await logAdminAction({
    actorId: admin.id,
    action: "RESTORE_EVENT",
    target: { type: "event", id: input.eventId },
  });
  revalidatePath("/dogadjaji");
  revalidatePath(`/dogadjaji/${input.eventId}`);
}
