"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getIO } from "@/lib/socket";
import { messageSchema } from "@/lib/validators";
import { createNotification } from "./notifications";

/**
 * Ukupan broj nepročitanih poruka za trenutnog korisnika (poruke tuđih
 * pošiljalaca novije od `lastReadAt` u svakoj konverzaciji). Koristi se za
 * badge na sidebar/bottom-nav i za dashboard „nova poruka" baner.
 */
export async function getUnreadMessageCount(): Promise<number> {
  const session = await auth();
  if (!session?.user?.id) return 0;
  const userId = session.user.id;

  const convs = await db.conversationParticipant.findMany({
    where: { userId },
    select: { conversationId: true, lastReadAt: true },
  });
  if (convs.length === 0) return 0;

  const counts = await Promise.all(
    convs.map((c) =>
      db.message.count({
        where: {
          conversationId: c.conversationId,
          senderId: { not: userId },
          createdAt: { gt: c.lastReadAt ?? new Date(0) },
        },
      }),
    ),
  );
  return counts.reduce((sum, x) => sum + x, 0);
}

export async function getOrCreateConversation(otherUserId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  if (session.user.id === otherUserId) {
    throw new Error("Ne možeš pokrenuti razgovor sa samim sobom");
  }

  const target = await db.user.findUnique({
    where: { id: otherUserId },
    select: { bannedAt: true },
  });
  if (target?.bannedAt) {
    throw new Error("Korisnik nije dostupan.");
  }

  const existing = await db.conversation.findFirst({
    where: {
      AND: [
        { participants: { some: { userId: session.user.id } } },
        { participants: { some: { userId: otherUserId } } },
      ],
    },
    include: {
      participants: { include: { user: { select: { id: true, name: true, image: true } } } },
    },
  });

  if (existing) return existing;

  return db.conversation.create({
    data: {
      participants: {
        create: [{ userId: session.user.id }, { userId: otherUserId }],
      },
    },
    include: {
      participants: { include: { user: { select: { id: true, name: true, image: true } } } },
    },
  });
}

export async function sendMessage(data: { conversationId: string; content: string }) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const { success: rateLimitOk } = rateLimit(`msg:${session.user.id}`, 30, 60 * 1000);
  if (!rateLimitOk) throw new Error("Previše poruka. Sačekajte minut.");

  const parsed = messageSchema.parse(data);

  // Verify user is participant
  const participant = await db.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId: parsed.conversationId,
        userId: session.user.id,
      },
    },
  });
  if (!participant) throw new Error("Not a participant");

  const message = await db.message.create({
    data: {
      conversationId: parsed.conversationId,
      senderId: session.user.id,
      content: parsed.content,
    },
    include: {
      sender: { select: { id: true, name: true, image: true } },
    },
  });

  // Update conversation timestamp
  await db.conversation.update({
    where: { id: parsed.conversationId },
    data: { lastMessageAt: new Date() },
  });

  // Update sender's last read
  await db.conversationParticipant.update({
    where: {
      conversationId_userId: {
        conversationId: parsed.conversationId,
        userId: session.user.id,
      },
    },
    data: { lastReadAt: new Date() },
  });

  // Notify recipients
  const recipients = await db.conversationParticipant.findMany({
    where: {
      conversationId: parsed.conversationId,
      userId: { not: session.user.id },
    },
  });

  for (const r of recipients) {
    await createNotification(
      r.userId,
      "NEW_MESSAGE",
      `Nova poruka — ${message.sender.name}`,
      parsed.content.substring(0, 100),
      `/poruke/${parsed.conversationId}`,
    );
  }

  // Emit via Socket.io
  const io = getIO();
  if (io) {
    io.to(`conversation:${parsed.conversationId}`).emit("new-message", message);
  }

  return message;
}

export async function getMessages(conversationId: string, cursor?: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const participant = await db.conversationParticipant.findUnique({
    where: {
      conversationId_userId: { conversationId, userId: session.user.id },
    },
  });
  if (!participant) throw new Error("Not a participant");

  const messages = await db.message.findMany({
    where: { conversationId },
    include: {
      sender: { select: { id: true, name: true, image: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  // Mark as read
  await db.conversationParticipant.update({
    where: {
      conversationId_userId: {
        conversationId,
        userId: session.user.id,
      },
    },
    data: { lastReadAt: new Date() },
  });

  return messages.reverse();
}

export async function getConversations() {
  const session = await auth();
  if (!session?.user) return [];

  return db.conversation.findMany({
    where: {
      participants: { some: { userId: session.user.id } },
    },
    include: {
      participants: {
        include: { user: { select: { id: true, name: true, image: true, lastActiveAt: true } } },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { sender: { select: { id: true, name: true } } },
      },
    },
    orderBy: { lastMessageAt: "desc" },
  });
}
