import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../.env.local"), override: true });

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

/**
 * Briše SVE demo naloge (email koji se završava na @bandmatch.test) sa svim
 * povezanim podacima (cascade). Pravi korisnici (drugi email-ovi) ostaju netaknuti.
 */

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL/DIRECT_URL nije postavljen");
  process.exit(1);
}
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  const targets = await prisma.user.findMany({
    where: { email: { endsWith: "@bandmatch.test" } },
    select: { id: true, email: true },
  });
  if (targets.length === 0) {
    console.log("Nema demo naloga za brisanje.");
    await prisma.$disconnect();
    return;
  }
  const ids = targets.map((t) => t.id);
  console.log(`Brišem ${targets.length} demo naloga:`);
  for (const t of targets) console.log(`  - ${t.email}`);

  // Redosled je bitan: Band/Event/Message/Review/... referenciraju User BEZ
  // onDelete:Cascade, pa ih moramo prvo ukloniti (uključujući unakrsne reference
  // gde je demo korisnik na bilo kojoj strani), inače brisanje korisnika puca na FK.
  // (Media, MusicianProfile, SecurityEvent, Warning(user) cascade-uju sa korisnikom.)

  // Konverzacije u kojima učestvuje demo korisnik (cascade: poruke + učesnici).
  const convs = await prisma.conversationParticipant.findMany({
    where: { userId: { in: ids } },
    select: { conversationId: true },
  });
  const convIds = [...new Set(convs.map((c) => c.conversationId))];
  if (convIds.length) await prisma.conversation.deleteMany({ where: { id: { in: convIds } } });

  // Bendovi koje je demo korisnik napravio (cascade: članovi/žanrovi/potrebe/pozivnice).
  await prisma.band.deleteMany({ where: { createdById: { in: ids } } });
  // Demo članstva / pozivnice u bendovima koji nisu demo.
  await prisma.bandMember.deleteMany({ where: { userId: { in: ids } } });
  await prisma.bandInvite.deleteMany({
    where: { OR: [{ invitedUserId: { in: ids } }, { invitedById: { in: ids } }] },
  });

  // Događaji demo kreatora (cascade: RSVP) + demo RSVP na tuđe događaje.
  await prisma.event.deleteMany({ where: { creatorId: { in: ids } } });
  await prisma.eventRSVP.deleteMany({ where: { userId: { in: ids } } });

  // Recenzije, sačuvani profili, prijave (demo na bilo kojoj strani) + izdata upozorenja.
  await prisma.review.deleteMany({
    where: { OR: [{ reviewerId: { in: ids } }, { reviewedId: { in: ids } }] },
  });
  await prisma.savedProfile.deleteMany({
    where: { OR: [{ saverId: { in: ids } }, { savedId: { in: ids } }] },
  });
  await prisma.report.deleteMany({
    where: { OR: [{ reporterId: { in: ids } }, { reportedId: { in: ids } }] },
  });
  await prisma.warning.deleteMany({ where: { issuedById: { in: ids } } });
  await prisma.schoolVerification.deleteMany({ where: { userId: { in: ids } } });
  await prisma.adminAction.deleteMany({ where: { actorId: { in: ids } } });
  // Self-relacija: ako je demo korisnik nekoga banovao, oslobodi tu vezu.
  await prisma.user.updateMany({
    where: { bannedById: { in: ids } },
    data: { bannedById: null },
  });

  const res = await prisma.user.deleteMany({
    where: { email: { endsWith: "@bandmatch.test" } },
  });
  console.log(`\n🗑️  obrisano ${res.count} demo naloga (sa svim povezanim podacima).`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
