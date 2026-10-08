"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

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
