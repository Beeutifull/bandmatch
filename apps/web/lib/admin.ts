import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import type { AdminActionType, Prisma } from "@prisma/client";

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || !session.user.isAdmin) {
    notFound();
  }
  return session.user;
}

export async function isAdminViewer(): Promise<boolean> {
  const session = await auth();
  return Boolean(session?.user?.isAdmin);
}

export async function logAdminAction(input: {
  actorId: string;
  action: AdminActionType;
  target: { type: "user" | "media" | "review" | "event" | "report"; id: string };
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
