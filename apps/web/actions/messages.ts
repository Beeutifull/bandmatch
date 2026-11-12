"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createNotification } from "@/lib/notifications";
import { rateLimit } from "@/lib/rate-limit";
import { getIO } from "@/lib/socket";
import { countUnreadMessages } from "@/lib/unread";
import { messageSchema } from "@/lib/validators";

/**
 * Ukupan broj nepročitanih poruka za trenutnog korisnika (poruke tuđih
 * pošiljalaca novije od `lastReadAt` u svakoj konverzaciji). Koristi se za
 * badge na sidebar/bottom-nav i za dashboard „nova poruka" baner.
 */
export async function getUnreadMessageCount(): Promise<number> {
  const session = await auth();
  if (!session?.user?.id) return 0;
  return countUnreadMessages(session.user.id);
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
    select: { userId: true },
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

  // Emituj odmah posle upisa: sagovornik vidi poruku bez čekanja na
  // ostala ažuriranja i notifikacije ispod.
  getIO()?.to(`conversation:${parsed.conversationId}`).emit("new-message", message);

  // Nezavisni upisi idu paralelno umesto jedan za drugim.
  const now = new Date();
  const [, , recipients] = await Promise.all([
    db.conversation.update({
      where: { id: parsed.conversationId },
      data: { lastMessageAt: now },
    }),
    db.conversationParticipant.update({
      where: {
        conversationId_userId: {
          conversationId: parsed.conversationId,
          userId: session.user.id,
        },
      },
      data: { lastReadAt: now },
    }),
    db.conversationParticipant.findMany({
      where: {
        conversationId: parsed.conversationId,
        userId: { not: session.user.id },
      },
      select: { userId: true },
    }),
  ]);

  await Promise.all(
    recipients.map((r) =>
      createNotification(
        r.userId,
        "NEW_MESSAGE",
        `Nova poruka — ${message.sender.name}`,
        parsed.content.substring(0, 100),
        `/poruke/${parsed.conversationId}`,
      ),
    ),
  );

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

  // Mark as read. Notifikacije za ovaj razgovor se gase zajedno sa porukama,
  // pa sledeća nova poruka ponovo sme da pošalje email (lib/notifications.ts).
  await Promise.all([
    db.conversationParticipant.update({
      where: {
        conversationId_userId: {
          conversationId,
          userId: session.user.id,
        },
      },
      data: { lastReadAt: new Date() },
    }),
    cursor
      ? null
      : db.notification.updateMany({
          where: {
            userId: session.user.id,
            type: "NEW_MESSAGE",
            link: `/poruke/${conversationId}`,
            read: false,
          },
          data: { read: true },
        }),
  ]);

  return messages.reverse();
}

/**
 * Označi razgovor kao pročitan. Poziva se kad poruka stigne uživo u već otvoren
 * razgovor: korisnik ju je video, pa ne sme da ostane u brojaču nepročitanih.
 */
export async function markConversationRead(conversationId: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  await Promise.all([
    db.conversationParticipant.updateMany({
      where: { conversationId, userId: session.user.id },
      data: { lastReadAt: new Date() },
    }),
    db.notification.updateMany({
      where: {
        userId: session.user.id,
        type: "NEW_MESSAGE",
        link: `/poruke/${conversationId}`,
        read: false,
      },
      data: { read: true },
    }),
  ]);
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
    // Lista u sidebar-u poruka: 100 najskorijih razgovora je dovoljno, a
    // bez limita svaki ulazak u poruke vuče sve razgovore korisnika.
    take: 100,
  });
}
