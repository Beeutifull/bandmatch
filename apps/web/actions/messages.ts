"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { pusherServer } from "@/lib/pusher";
import { messageSchema } from "@/lib/validators";

export async function getOrCreateConversation(otherUserId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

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
        create: [
          { userId: session.user.id },
          { userId: otherUserId },
        ],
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

  // Trigger Pusher event
  await pusherServer.trigger(
    `private-conversation-${parsed.conversationId}`,
    "new-message",
    message
  );

  return message;
}

export async function getMessages(conversationId: string, cursor?: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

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
        include: { user: { select: { id: true, name: true, image: true } } },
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
