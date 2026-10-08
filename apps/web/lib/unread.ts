import { db } from "@/lib/db";

/**
 * Jedan SQL upit umesto 1 + N (po jedan `count` za svaku konverziju).
 * Koriste ga badge akcija i dashboard.
 */
export async function countUnreadMessages(userId: string): Promise<number> {
  const rows = await db.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS n
    FROM message m
    JOIN conversation_participant cp
      ON cp.conversation_id = m.conversation_id AND cp.user_id = ${userId}
    WHERE m.sender_id <> ${userId}
      AND m.created_at > COALESCE(cp.last_read_at, 'epoch'::timestamp)
  `;
  return rows[0]?.n ?? 0;
}
