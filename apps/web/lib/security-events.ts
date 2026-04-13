import { db } from "@/lib/db";
import type { SecurityEventType } from "@prisma/client";
import { headers } from "next/headers";

type LogInput = {
  userId: string;
  type: SecurityEventType;
  metadata?: Record<string, unknown>;
};

export async function logSecurityEvent({
  userId,
  type,
  metadata,
}: LogInput): Promise<void> {
  try {
    const h = await headers();
    const forwardedFor = h.get("x-forwarded-for");
    const ipAddress =
      forwardedFor?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? undefined;
    const userAgent = h.get("user-agent") ?? undefined;

    await db.securityEvent.create({
      data: {
        userId,
        type,
        ipAddress,
        userAgent,
        metadata: metadata ? (metadata as object) : undefined,
      },
    });
  } catch (err) {
    // Audit-log failure must never break the security action
    console.error("[security-event] log failed", err);
  }
}
