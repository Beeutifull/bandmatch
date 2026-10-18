"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { countUnreadMessages } from "@/lib/unread";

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

/**
 * Oba brojača (poruke i notifikacije) u jednom pozivu. Next izvršava server
 * akcije jednu po jednu, pa su ranije zvono i tri bedža poruka slali četiri
 * do pet zahteva zaredom na svakom učitavanju.
 */
export async function getUnreadCounts(): Promise<{ messages: number; notifications: number }> {
  const session = await auth();
  if (!session?.user?.id) return { messages: 0, notifications: 0 };
  const userId = session.user.id;
  const [messages, notifications] = await Promise.all([
    countUnreadMessages(userId),
    db.notification.count({ where: { userId, read: false } }),
  ]);
  return { messages, notifications };
}
