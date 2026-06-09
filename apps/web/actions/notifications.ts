"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendNotificationEmail } from "@/lib/email";
import { getIO } from "@/lib/socket";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function createNotification(
  userId: string,
  type:
    | "NEW_MESSAGE"
    | "NEW_MATCH"
    | "PROFILE_VIEW"
    | "EVENT_REMINDER"
    | "REVIEW_RECEIVED"
    | "SCHOOL_VERIFIED"
    | "BAND_INVITE"
    | "BAND_ACCEPTED",
  title: string,
  body: string,
  link?: string,
) {
  const notification = await db.notification.create({
    data: { userId, type, title, body, link },
  });

  const io = getIO();
  if (io) {
    io.to(`user:${userId}`).emit("notification:new", notification);
  }

  if (type === "NEW_MESSAGE" || type === "NEW_MATCH") {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true, emailNotifications: true },
    });
    if (user?.email && user.emailNotifications) {
      // Best-effort — pad email servisa ne sme da sruši glavnu akciju (poruka je već upisana).
      try {
        await sendNotificationEmail(
          user.email,
          escapeHtml(title),
          `<p>Zdravo ${escapeHtml(user.name)},</p><p>${escapeHtml(body)}</p>${link ? `<p><a href="${process.env.NEXT_PUBLIC_APP_URL}${encodeURI(link)}">Pogledaj</a></p>` : ""}`,
        );
      } catch (err) {
        console.error("[notification-email] send failed", err);
      }
    }
  }

  return notification;
}

export async function getNotifications() {
  const session = await auth();
  if (!session?.user) return [];
  return db.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function markNotificationsRead(ids: string[]) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  await db.notification.updateMany({
    where: { id: { in: ids }, userId: session.user.id },
    data: { read: true },
  });
}

export async function getUnreadCount() {
  const session = await auth();
  if (!session?.user) return 0;
  return db.notification.count({
    where: { userId: session.user.id, read: false },
  });
}
