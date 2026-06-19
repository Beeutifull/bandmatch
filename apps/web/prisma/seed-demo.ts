import path from "node:path";
import dotenv from "dotenv";

// Učitaj .env (kad se pokreće lokalno; na produkciji env dolazi iz okruženja).
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../.env.local"), override: true });

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { ensureReferenceData } from "../lib/seed-reference";

/**
 * DEMO profili za produkciju — rodno usklađeni avatari (eksterni URL, ne zavise
 * od storage-a), realni podaci, malo profila. Bezbedno za ponovno pokretanje
 * (preskače postojeće po email-u). Brisanje: `pnpm unseed:demo`.
 */

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL/DIRECT_URL nije postavljen");
  process.exit(1);
}
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const cities: Record<string, { lat: number; lng: number }> = {
  Beograd: { lat: 44.7866, lng: 20.4489 },
  "Novi Sad": { lat: 45.2671, lng: 19.8335 },
  Niš: { lat: 43.3209, lng: 21.8958 },
  Kragujevac: { lat: 44.0128, lng: 20.9114 },
  Subotica: { lat: 46.1006, lng: 19.6651 },
};

type Exp = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";
type Look = "BAND" | "JAM_SESSION" | "STUDIO_RECORDING" | "TEACHING" | "GIG" | "COLLABORATION";

interface Demo {
  email: string;
  name: string;
  gender: "MALE" | "FEMALE";
  avatar: "men" | "women";
  avatarIndex: number;
  birthYear: number;
  city: string;
  bio: string;
  experienceLevel: Exp;
  lookingFor: Look[];
  availableDays: number[];
  musicEducation: "SELF_TAUGHT" | "MUSIC_SCHOOL" | "UNIVERSITY" | "CONSERVATORY" | "PRIVATE_LESSONS";
  commitment: "HOBBY" | "PART_TIME" | "PROFESSIONAL";
  travelRadius: "CITY_ONLY" | "REGIONAL" | "COUNTRY" | "INTERNATIONAL";
  instruments: { name: string; skillLevel: Exp; isPrimary: boolean }[];
  genres: string[]; // slugovi
}

const DEMO: Demo[] = [
  {
    email: "demo-1@bandmatch.test",
    name: "Jelena Kovačević",
    gender: "FEMALE", avatar: "women", avatarIndex: 1, birthYear: 1995,
    city: "Beograd",
    bio: "Pevačica sa iskustvom u pop i soul muzici. Tražim bend za redovne svirke po Beogradu.",
    experienceLevel: "ADVANCED", lookingFor: ["BAND", "GIG"], availableDays: [1, 3, 5],
    musicEducation: "MUSIC_SCHOOL", commitment: "PART_TIME", travelRadius: "REGIONAL",
    instruments: [{ name: "Vokal", skillLevel: "ADVANCED", isPrimary: true }],
    genres: ["pop", "soul", "rnb"],
  },
  {
    email: "demo-2@bandmatch.test",
    name: "Marko Ilić",
    gender: "MALE", avatar: "men", avatarIndex: 2, birthYear: 1993,
    city: "Novi Sad",
    bio: "Gitarista, sviram rok i blues 10+ godina. Otvoren za saradnju i studijski rad.",
    experienceLevel: "PROFESSIONAL", lookingFor: ["BAND", "STUDIO_RECORDING", "COLLABORATION"], availableDays: [2, 4, 6],
    musicEducation: "SELF_TAUGHT", commitment: "PROFESSIONAL", travelRadius: "COUNTRY",
    instruments: [{ name: "Električna gitara", skillLevel: "PROFESSIONAL", isPrimary: true }],
    genres: ["rock", "blues", "alternativa"],
  },
  {
    email: "demo-3@bandmatch.test",
    name: "Ana Marković",
    gender: "FEMALE", avatar: "women", avatarIndex: 3, birthYear: 1998,
    city: "Beograd",
    bio: "Klavijaturistkinja, volim jazz i funk. Tražim ljude za jam sešene vikendom.",
    experienceLevel: "INTERMEDIATE", lookingFor: ["JAM_SESSION", "BAND"], availableDays: [5, 6, 0],
    musicEducation: "CONSERVATORY", commitment: "PART_TIME", travelRadius: "CITY_ONLY",
    instruments: [{ name: "Klavir", skillLevel: "ADVANCED", isPrimary: true }, { name: "Sintisajzer", skillLevel: "INTERMEDIATE", isPrimary: false }],
    genres: ["jazz", "funk", "soul"],
  },
  {
    email: "demo-4@bandmatch.test",
    name: "Nikola Đorđević",
    gender: "MALE", avatar: "men", avatarIndex: 4, birthYear: 1996,
    city: "Niš",
    bio: "Bubnjar, energičan i precizan. Sviram metal i hard rock, tražim ozbiljan bend.",
    experienceLevel: "ADVANCED", lookingFor: ["BAND", "GIG"], availableDays: [1, 2, 3, 4],
    musicEducation: "PRIVATE_LESSONS", commitment: "PART_TIME", travelRadius: "REGIONAL",
    instruments: [{ name: "Bubnjevi", skillLevel: "ADVANCED", isPrimary: true }],
    genres: ["metal", "rock", "punk"],
  },
  {
    email: "demo-5@bandmatch.test",
    name: "Milica Stanković",
    gender: "FEMALE", avatar: "women", avatarIndex: 5, birthYear: 2000,
    city: "Kragujevac",
    bio: "Violinistkinja, klasično obrazovanje, volim i etno i alternativu. Otvorena za projekte.",
    experienceLevel: "ADVANCED", lookingFor: ["COLLABORATION", "STUDIO_RECORDING"], availableDays: [3, 4, 5],
    musicEducation: "UNIVERSITY", commitment: "PROFESSIONAL", travelRadius: "COUNTRY",
    instruments: [{ name: "Violina", skillLevel: "PROFESSIONAL", isPrimary: true }],
    genres: ["klasicna", "etno", "alternativa"],
  },
  {
    email: "demo-6@bandmatch.test",
    name: "Stefan Pavlović",
    gender: "MALE", avatar: "men", avatarIndex: 6, birthYear: 1991,
    city: "Beograd",
    bio: "Bas gitarista i producent. Radim na svom studiju, tražim vokale i saradnike.",
    experienceLevel: "PROFESSIONAL", lookingFor: ["STUDIO_RECORDING", "COLLABORATION"], availableDays: [1, 2, 5, 6],
    musicEducation: "SELF_TAUGHT", commitment: "PROFESSIONAL", travelRadius: "INTERNATIONAL",
    instruments: [{ name: "Bas gitara", skillLevel: "PROFESSIONAL", isPrimary: true }, { name: "Audio produkcija", skillLevel: "ADVANCED", isPrimary: false }],
    genres: ["funk", "hip-hop", "elektronska"],
  },
  {
    email: "demo-7@bandmatch.test",
    name: "Teodora Lazić",
    gender: "FEMALE", avatar: "women", avatarIndex: 7, birthYear: 1994,
    city: "Novi Sad",
    bio: "Kantautorka, sviram akustičnu gitaru i pišem pesme. Tražim bend za indie zvuk.",
    experienceLevel: "INTERMEDIATE", lookingFor: ["BAND", "COLLABORATION"], availableDays: [4, 5, 6],
    musicEducation: "PRIVATE_LESSONS", commitment: "PART_TIME", travelRadius: "REGIONAL",
    instruments: [{ name: "Akustična gitara", skillLevel: "INTERMEDIATE", isPrimary: true }, { name: "Vokal", skillLevel: "INTERMEDIATE", isPrimary: false }],
    genres: ["indie", "folk", "pop"],
  },
  {
    email: "demo-8@bandmatch.test",
    name: "Vukašin Jovanović",
    gender: "MALE", avatar: "men", avatarIndex: 8, birthYear: 1988,
    city: "Beograd",
    bio: "Saksofonista, jazz i funk scena. Sviram po klubovima, otvoren za nove projekte i svirke.",
    experienceLevel: "PROFESSIONAL", lookingFor: ["GIG", "JAM_SESSION", "BAND"], availableDays: [2, 3, 6, 0],
    musicEducation: "CONSERVATORY", commitment: "PROFESSIONAL", travelRadius: "COUNTRY",
    instruments: [{ name: "Saksofon", skillLevel: "PROFESSIONAL", isPrimary: true }],
    genres: ["jazz", "funk", "soul"],
  },
  {
    email: "demo-9@bandmatch.test",
    name: "Ivana Petrović",
    gender: "FEMALE", avatar: "women", avatarIndex: 9, birthYear: 1997,
    city: "Subotica",
    bio: "DJ i producentkinja elektronske muzike. Tražim vokale za kolaboracije i nastupe.",
    experienceLevel: "ADVANCED", lookingFor: ["COLLABORATION", "GIG"], availableDays: [5, 6],
    musicEducation: "SELF_TAUGHT", commitment: "PART_TIME", travelRadius: "REGIONAL",
    instruments: [{ name: "DJ / Turntables", skillLevel: "ADVANCED", isPrimary: true }, { name: "Audio produkcija", skillLevel: "INTERMEDIATE", isPrimary: false }],
    genres: ["elektronska", "pop", "hip-hop"],
  },
  {
    email: "demo-10@bandmatch.test",
    name: "Luka Nikolić",
    gender: "MALE", avatar: "men", avatarIndex: 10, birthYear: 1999,
    city: "Niš",
    bio: "Pevač i ritam gitarista. Sviram rok i pop, počinjem ozbiljnije i tražim bend za vežbanje.",
    experienceLevel: "BEGINNER", lookingFor: ["BAND", "JAM_SESSION"], availableDays: [1, 3, 5, 6],
    musicEducation: "SELF_TAUGHT", commitment: "HOBBY", travelRadius: "CITY_ONLY",
    instruments: [{ name: "Akustična gitara", skillLevel: "BEGINNER", isPrimary: true }, { name: "Vokal", skillLevel: "INTERMEDIATE", isPrimary: false }],
    genres: ["rock", "pop", "indie"],
  },
];

async function main() {
  await ensureReferenceData(prisma);

  const [genres, instruments] = await Promise.all([
    prisma.genre.findMany(),
    prisma.instrument.findMany(),
  ]);
  const genreMap = Object.fromEntries(genres.map((g) => [g.slug, g.id]));
  const instMap = Object.fromEntries(instruments.map((i) => [i.name, i.id]));
  const passwordHash = await bcrypt.hash("Demo123!", 10);

  let created = 0;
  for (const d of DEMO) {
    const existing = await prisma.user.findUnique({ where: { email: d.email } });
    if (existing) {
      console.log(`↷ preskačem (postoji): ${d.email}`);
      continue;
    }
    const coords = cities[d.city] ?? { lat: 44.7866, lng: 20.4489 };
    const image = `https://randomuser.me/api/portraits/${d.avatar}/${d.avatarIndex}.jpg`;

    const user = await prisma.user.create({
      data: {
        email: d.email,
        name: d.name,
        passwordHash,
        emailVerified: new Date(),
        image,
        gender: d.gender,
        birthYear: d.birthYear,
      },
    });

    const profile = await prisma.musicianProfile.create({
      data: {
        userId: user.id,
        bio: d.bio,
        experienceLevel: d.experienceLevel,
        city: d.city,
        latitude: coords.lat,
        longitude: coords.lng,
        lookingFor: d.lookingFor,
        availableDays: d.availableDays,
        musicEducation: d.musicEducation,
        commitment: d.commitment,
        travelRadius: d.travelRadius,
        onboardingCompletedAt: new Date(),
        instruments: {
          create: d.instruments
            .filter((i) => instMap[i.name])
            .map((i) => ({ instrumentId: instMap[i.name], skillLevel: i.skillLevel, isPrimary: i.isPrimary })),
        },
        genres: {
          create: d.genres.filter((s) => genreMap[s]).map((s) => ({ genreId: genreMap[s] })),
        },
      },
    });

    void profile;
    created++;
    console.log(`✓ ${d.name} (${d.gender}, ${d.city})`);
  }

  console.log(`\n🌱 demo seed gotov — kreirano ${created}, ukupno ${DEMO.length} definisano.`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
