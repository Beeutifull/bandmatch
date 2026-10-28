import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../.env.local"), override: true });

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { seedDemoAll } from "../lib/seed-demo-data";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL/DIRECT_URL nije postavljen");
  process.exit(1);
}
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

seedDemoAll(prisma)
  .then(async (r) => {
    console.log(
      `🌱 demo seed gotov — profili:+${r.profiles}, media:+${r.media}, bendovi:+${r.bands}, konverzacije:+${r.conversations}, događaji:+${r.events}, škola:+${r.school}, gosti:+${r.guests}`,
    );
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
