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
    select: { email: true },
  });
  if (targets.length === 0) {
    console.log("Nema demo naloga za brisanje.");
    await prisma.$disconnect();
    return;
  }
  console.log(`Brišem ${targets.length} demo naloga:`);
  for (const t of targets) console.log(`  - ${t.email}`);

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
