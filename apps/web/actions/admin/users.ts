"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdminAction, notifyReporter, requireSuperAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { sendBannedEmail, sendUnbannedEmail } from "@/lib/email";
import { disconnectUserSockets } from "@/lib/socket";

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

export async function warnUser(input: { userId: string; reason: string; reportId?: string }) {
  const admin = await requireSuperAdmin();
  const reason = parseReason(input.reason);

  await db.$transaction(async (tx) => {
    await tx.warning.create({
      data: { userId: input.userId, reason, issuedById: admin.id },
    });
    await tx.user.update({
      where: { id: input.userId },
      data: { warningCount: { increment: 1 } },
    });
    await tx.notification.create({
      data: {
        userId: input.userId,
        type: "ADMIN_WARNING",
        title: "Upozorenje od administracije",
        body: `Dobio si upozorenje: ${reason}. Ponavljanje može dovesti do bana.`,
      },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "WARN",
      target: { type: "user", id: input.userId },
      reason,
      metadata: input.reportId ? { reportId: input.reportId } : undefined,
      tx,
    });
    if (input.reportId) {
      await tx.report.update({
        where: { id: input.reportId },
        data: { status: "RESOLVED", resolvedAt: new Date() },
      });
    }
  });

  if (input.reportId) {
    await notifyReporter(input.reportId);
  }

  revalidatePath("/admin/prijave");
  revalidatePath(`/admin/korisnici/${input.userId}`);
}

export async function banUser(input: { userId: string; reason: string; reportId?: string }) {
  const admin = await requireSuperAdmin();
  const reason = parseReason(input.reason);

  if (input.userId === admin.id) {
    throw new Error("Ne možeš banovati sopstveni nalog");
  }

  const result = await db.$transaction(async (tx) => {
    // 1) Mark user banned + bump tokenVersion (invalidira aktivne sesije)
    await tx.user.update({
      where: { id: input.userId },
      data: {
        bannedAt: new Date(),
        bannedReason: reason,
        bannedById: admin.id,
        tokenVersion: { increment: 1 },
      },
    });

    // 2) Cascade: bend ADMIN handling
    const memberships = await tx.bandMember.findMany({
      where: { userId: input.userId, role: "ADMIN" },
      select: { bandId: true },
    });

    let bandsDeleted = 0;
    let bandsPromoted = 0;

    for (const { bandId } of memberships) {
      const otherAdmin = await tx.bandMember.findFirst({
        where: { bandId, userId: { not: input.userId }, role: "ADMIN" },
        select: { userId: true },
      });
      if (otherAdmin) continue;

      const candidate = await tx.bandMember.findFirst({
        where: { bandId, userId: { not: input.userId }, role: "MEMBER" },
        orderBy: { joinedAt: "asc" },
        select: { userId: true },
      });
      if (candidate) {
        await tx.bandMember.update({
          where: { bandId_userId: { bandId, userId: candidate.userId } },
          data: { role: "ADMIN" },
        });
        bandsPromoted += 1;
      } else {
        await tx.band.delete({ where: { id: bandId } });
        bandsDeleted += 1;
      }
    }

    // 3) Ukloni banovanog iz svih membership-a (uključujući one gde je promoted)
    await tx.bandMember.deleteMany({ where: { userId: input.userId } });

    // 4) Cancel events koje je kreirao
    const eventsCanceled = await tx.event.updateMany({
      where: { creatorId: input.userId, cancelledAt: null },
      data: {
        cancelledAt: new Date(),
        cancelledById: admin.id,
        cancelledReason: "Kreator banovan",
      },
    });

    // 5) Obriši pending invites (sent ili received) — InviteStatus nema CANCELED
    const invitesDeleted = await tx.bandInvite.deleteMany({
      where: {
        OR: [{ invitedUserId: input.userId }, { invitedById: input.userId }],
        status: "PENDING",
      },
    });

    // 6) Audit
    await logAdminAction({
      actorId: admin.id,
      action: "BAN",
      target: { type: "user", id: input.userId },
      reason,
      metadata: {
        bandsDeleted,
        bandsPromoted,
        eventsCanceled: eventsCanceled.count,
        invitesDeleted: invitesDeleted.count,
        reportId: input.reportId,
      },
      tx,
    });

    // 7) Resolve linked report
    if (input.reportId) {
      await tx.report.update({
        where: { id: input.reportId },
        data: { status: "RESOLVED", resolvedAt: new Date() },
      });
    }

    return {
      bandsDeleted,
      bandsPromoted,
      eventsCanceled: eventsCanceled.count,
      invitesDeleted: invitesDeleted.count,
    };
  });

  if (input.reportId) {
    await notifyReporter(input.reportId);
  }

  // Ban važi i za već otvorene socket konekcije, ne samo za nove zahteve.
  disconnectUserSockets(input.userId);
  sendBannedEmail(input.userId, reason).catch((e) => console.error("[ban-email]", e));

  revalidatePath("/admin/prijave");
  revalidatePath("/admin/korisnici");
  revalidatePath(`/admin/korisnici/${input.userId}`);

  return result;
}

export async function unbanUser(input: { userId: string; reason?: string }) {
  const admin = await requireSuperAdmin();

  if (input.userId === admin.id) {
    throw new Error("Ne možeš menjati status sopstvenog naloga");
  }

  await db.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: input.userId },
      data: {
        bannedAt: null,
        bannedReason: null,
        bannedById: null,
        tokenVersion: { increment: 1 },
      },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "UNBAN",
      target: { type: "user", id: input.userId },
      reason: input.reason,
      tx,
    });
  });

  sendUnbannedEmail(input.userId).catch((e) => console.error("[unban-email]", e));

  revalidatePath("/admin/korisnici");
  revalidatePath(`/admin/korisnici/${input.userId}`);
}
