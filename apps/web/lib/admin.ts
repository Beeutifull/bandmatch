import type { AdminActionType, Prisma } from "@prisma/client";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

// Dve admin uloge:
// - super admin (`isAdmin`): moderacija, analitika, korisnici, audit, pravljenje škola
//   i dodela osoblja. Bootstrap preko ADMIN_EMAILS.
// - osoblje škole (`staffSchoolId`): samo kodovi i polaznici svoje škole.
// Ne-ovlašćen pristup vraća 404 (stealth), isto kao ranije.

/** Samo super admin. Koristi se na svakoj stranici i akciji van školskog dela. */
export async function requireSuperAdmin() {
  const session = await auth();
  if (!session?.user?.id || !session.user.isAdmin) {
    notFound();
  }
  return session.user;
}

/** Super admin ili osoblje bilo koje škole: pristup admin layout-u. */
export async function requireAdminPanelAccess() {
  const session = await auth();
  const user = session?.user;
  if (!user?.id || (!user.isAdmin && !user.staffSchoolId)) {
    notFound();
  }
  return user;
}

/** Super admin ili osoblje baš ove škole. */
export async function requireSchoolManager(schoolId: string) {
  const user = await requireAdminPanelAccess();
  if (!user.isAdmin && user.staffSchoolId !== schoolId) {
    notFound();
  }
  return user;
}

export async function isAdminViewer(): Promise<boolean> {
  const session = await auth();
  return Boolean(session?.user?.isAdmin);
}

export async function logAdminAction(input: {
  actorId: string;
  action: AdminActionType;
  target: {
    type:
      | "user"
      | "media"
      | "review"
      | "event"
      | "report"
      | "school"
      | "school_code"
      | "school_verification";
    id: string;
  };
  reason?: string;
  metadata?: Prisma.JsonObject;
  tx?: Prisma.TransactionClient;
}): Promise<void> {
  const client = input.tx ?? db;
  await client.adminAction.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      targetType: input.target.type,
      targetId: input.target.id,
      reason: input.reason,
      metadata: input.metadata,
    },
  });
}

/**
 * Idempotent: kreira REPORT_REVIEWED notifikaciju za reportera, max 1 po reportu.
 * Marker u body text-u `[r:<reportId>] ...` se koristi za detekciju postojećeg notif-a.
 * Pozivati van transakcije (posle commit-a) jer je ovo side-effect koji ne sme da blokira.
 */
export async function notifyReporter(reportId: string): Promise<void> {
  const report = await db.report.findUnique({
    where: { id: reportId },
    select: { id: true, reporterId: true },
  });
  if (!report) return;

  const marker = `[r:${report.id}]`;
  const existing = await db.notification.findFirst({
    where: {
      userId: report.reporterId,
      type: "REPORT_REVIEWED",
      body: { contains: marker },
    },
    select: { id: true },
  });
  if (existing) return;

  await db.notification.create({
    data: {
      userId: report.reporterId,
      type: "REPORT_REVIEWED",
      title: "Tvoja prijava je razmotrena",
      body: `${marker} Hvala što si nam prijavio. Tvoja prijava je razmotrena.`,
    },
  });
}
