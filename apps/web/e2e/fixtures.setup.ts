import { writeFileSync } from "node:fs";
import { test as setup } from "@playwright/test";
import { db } from "../lib/db";

/**
 * Resolves seeded entity IDs at runtime and writes them to e2e/.fixtures.json.
 *
 * Seed IDs are non-deterministic cuids, so specs must not hardcode them — they
 * read this file via e2e/fixtures.ts. This keeps the suite portable across any
 * freshly-seeded database (local or CI).
 *
 * Runs in the `setup` project (see playwright.config.ts), before authed specs.
 */
setup("resolve seed fixtures", async () => {
  const byName = (name: string) =>
    db.user.findFirstOrThrow({ where: { name }, select: { id: true, image: true } });

  const [milica, nikola, vuk] = await Promise.all([
    byName("Milica Petrović"),
    byName("Nikola Jovanović"),
    byName("Vuk Popović"),
  ]);

  const cancelledEvent = await db.event.findFirstOrThrow({
    where: { cancelledAt: { not: null }, creator: { bannedAt: null } },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  const conversation = await db.conversation.findFirstOrThrow({
    where: {
      AND: [
        { participants: { some: { userId: milica.id } } },
        { participants: { some: { userId: nikola.id } } },
      ],
    },
    select: { id: true },
  });

  if (!milica.image) throw new Error("Milica's seeded avatar (user.image) is missing");

  const fixtures = {
    milicaId: milica.id,
    milicaAvatarUrl: milica.image,
    nikolaId: nikola.id,
    vukId: vuk.id,
    cancelledEventId: cancelledEvent.id,
    milicaNikolaConversationId: conversation.id,
  };

  writeFileSync("e2e/.fixtures.json", `${JSON.stringify(fixtures, null, 2)}\n`);
  await db.$disconnect();
});
