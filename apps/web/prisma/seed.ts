import dotenv from "dotenv";
import path from "path";

// Load .env from the web app root (where this script runs from)
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../.env.local"), override: true });

import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

const genres = [
  { name: "Rock", slug: "rock" },
  { name: "Pop", slug: "pop" },
  { name: "Metal", slug: "metal" },
  { name: "Jazz", slug: "jazz" },
  { name: "Blues", slug: "blues" },
  { name: "Folk", slug: "folk" },
  { name: "R&B", slug: "rnb" },
  { name: "Hip-Hop", slug: "hip-hop" },
  { name: "Elektronska", slug: "elektronska" },
  { name: "Funk", slug: "funk" },
  { name: "Punk", slug: "punk" },
  { name: "Country", slug: "country" },
  { name: "Reggae", slug: "reggae" },
  { name: "Soul", slug: "soul" },
  { name: "Klasična", slug: "klasicna" },
  { name: "Turbo-folk", slug: "turbo-folk" },
  { name: "Alternativa", slug: "alternativa" },
  { name: "Indie", slug: "indie" },
  { name: "Ska", slug: "ska" },
  { name: "Etno", slug: "etno" },
];

const instruments = [
  { name: "Vokal", icon: "mic", category: "Vokali" },
  { name: "Prateći vokal", icon: "mic", category: "Vokali" },
  { name: "Električna gitara", icon: "guitar-electric", category: "Gitare" },
  { name: "Akustična gitara", icon: "guitar", category: "Gitare" },
  { name: "Bas gitara", icon: "guitar-electric", category: "Gitare" },
  { name: "Bubnjevi", icon: "drum", category: "Udaraljke" },
  { name: "Perkusije", icon: "drum", category: "Udaraljke" },
  { name: "Klavir", icon: "piano", category: "Klavijature" },
  { name: "Sintisajzer", icon: "piano", category: "Klavijature" },
  { name: "Orgulje", icon: "piano", category: "Klavijature" },
  { name: "Harmonika", icon: "accordion", category: "Klavijature" },
  { name: "Violina", icon: "violin", category: "Gudački" },
  { name: "Viola", icon: "violin", category: "Gudački" },
  { name: "Violončelo", icon: "violin", category: "Gudački" },
  { name: "Kontrabas", icon: "violin", category: "Gudački" },
  { name: "Saksofon", icon: "saxophone", category: "Duvački" },
  { name: "Truba", icon: "trumpet", category: "Duvački" },
  { name: "Trombon", icon: "trumpet", category: "Duvački" },
  { name: "Flauta", icon: "flute", category: "Duvački" },
  { name: "Klarinet", icon: "clarinet", category: "Duvački" },
  { name: "DJ / Turntables", icon: "disc", category: "Elektronika" },
  { name: "Audio produkcija", icon: "sliders", category: "Elektronika" },
];

const schoolPartners = [
  {
    name: "SuperVoice & Pegart Studio",
    slug: "supervoice",
    city: "Beograd",
    websiteUrl: "https://supervoice.rs",
    description:
      "Škola pevanja sa 7 programa (Pop, Rock, R&B, Jazz, Folk) i škola audio produkcije. Jedini sertifikovani Steinberg centar u Srbiji. Osnivači: Petar i Suzana Branković.",
    isActive: true,
  },
];

async function main() {
  console.log("Seeding genres...");
  for (const genre of genres) {
    await prisma.genre.upsert({
      where: { slug: genre.slug },
      update: {},
      create: genre,
    });
  }

  console.log("Seeding instruments...");
  for (const instrument of instruments) {
    await prisma.instrument.upsert({
      where: { name: instrument.name },
      update: {},
      create: instrument,
    });
  }

  console.log("Seeding school partners...");
  for (const school of schoolPartners) {
    await prisma.schoolPartner.upsert({
      where: { slug: school.slug },
      update: {},
      create: school,
    });
  }

  console.log("Seed complete.");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
