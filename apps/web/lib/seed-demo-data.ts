import type { Prisma, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { type DemoGuest, parseDemoGuests } from "./demo-guests";
import { ensureReferenceData } from "./seed-reference";

/**
 * DEMO profili (rodno usklađeni eksterni avatari, realni podaci). Reusable —
 * poziva se iz CLI skripte (prisma/seed-demo.ts) i iz boot hook-a u
 * custom-server.ts (kad je SEED_DEMO=true). Idempotentno: preskače po email-u.
 */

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
  musicEducation:
    | "SELF_TAUGHT"
    | "MUSIC_SCHOOL"
    | "UNIVERSITY"
    | "CONSERVATORY"
    | "PRIVATE_LESSONS";
  commitment: "HOBBY" | "PART_TIME" | "PROFESSIONAL";
  travelRadius: "CITY_ONLY" | "REGIONAL" | "COUNTRY" | "INTERNATIONAL";
  instruments: { name: string; skillLevel: Exp; isPrimary: boolean }[];
  genres: string[];
}

export const DEMO: Demo[] = [
  {
    email: "demo-1@bandmatch.test",
    name: "Jelena Kovačević",
    gender: "FEMALE",
    avatar: "women",
    avatarIndex: 1,
    birthYear: 1995,
    city: "Beograd",
    bio: "Pevačica sa iskustvom u pop i soul muzici. Tražim bend za redovne svirke po Beogradu.",
    experienceLevel: "ADVANCED",
    lookingFor: ["BAND", "GIG"],
    availableDays: [1, 3, 5],
    musicEducation: "MUSIC_SCHOOL",
    commitment: "PART_TIME",
    travelRadius: "REGIONAL",
    instruments: [{ name: "Vokal", skillLevel: "ADVANCED", isPrimary: true }],
    genres: ["pop", "soul", "rnb"],
  },
  {
    email: "demo-2@bandmatch.test",
    name: "Marko Ilić",
    gender: "MALE",
    avatar: "men",
    avatarIndex: 2,
    birthYear: 1993,
    city: "Novi Sad",
    bio: "Gitarista, sviram rok i blues 10+ godina. Otvoren za saradnju i studijski rad.",
    experienceLevel: "PROFESSIONAL",
    lookingFor: ["BAND", "STUDIO_RECORDING", "COLLABORATION"],
    availableDays: [2, 4, 6],
    musicEducation: "SELF_TAUGHT",
    commitment: "PROFESSIONAL",
    travelRadius: "COUNTRY",
    instruments: [{ name: "Električna gitara", skillLevel: "PROFESSIONAL", isPrimary: true }],
    genres: ["rock", "blues", "alternativa"],
  },
  {
    email: "demo-3@bandmatch.test",
    name: "Ana Marković",
    gender: "FEMALE",
    avatar: "women",
    avatarIndex: 3,
    birthYear: 1998,
    city: "Beograd",
    bio: "Klavijaturistkinja, volim jazz i funk. Tražim ljude za jam sešene vikendom.",
    experienceLevel: "INTERMEDIATE",
    lookingFor: ["JAM_SESSION", "BAND"],
    availableDays: [5, 6, 0],
    musicEducation: "CONSERVATORY",
    commitment: "PART_TIME",
    travelRadius: "CITY_ONLY",
    instruments: [
      { name: "Klavir", skillLevel: "ADVANCED", isPrimary: true },
      { name: "Sintisajzer", skillLevel: "INTERMEDIATE", isPrimary: false },
    ],
    genres: ["jazz", "funk", "soul"],
  },
  {
    email: "demo-4@bandmatch.test",
    name: "Nikola Đorđević",
    gender: "MALE",
    avatar: "men",
    avatarIndex: 4,
    birthYear: 1996,
    city: "Niš",
    bio: "Bubnjar, energičan i precizan. Sviram metal i hard rock, tražim ozbiljan bend.",
    experienceLevel: "ADVANCED",
    lookingFor: ["BAND", "GIG"],
    availableDays: [1, 2, 3, 4],
    musicEducation: "PRIVATE_LESSONS",
    commitment: "PART_TIME",
    travelRadius: "REGIONAL",
    instruments: [{ name: "Bubnjevi", skillLevel: "ADVANCED", isPrimary: true }],
    genres: ["metal", "rock", "punk"],
  },
  {
    email: "demo-5@bandmatch.test",
    name: "Milica Stanković",
    gender: "FEMALE",
    avatar: "women",
    avatarIndex: 5,
    birthYear: 2000,
    city: "Kragujevac",
    bio: "Violinistkinja, klasično obrazovanje, volim i etno i alternativu. Otvorena za projekte.",
    experienceLevel: "ADVANCED",
    lookingFor: ["COLLABORATION", "STUDIO_RECORDING"],
    availableDays: [3, 4, 5],
    musicEducation: "UNIVERSITY",
    commitment: "PROFESSIONAL",
    travelRadius: "COUNTRY",
    instruments: [{ name: "Violina", skillLevel: "PROFESSIONAL", isPrimary: true }],
    genres: ["klasicna", "etno", "alternativa"],
  },
  {
    email: "demo-6@bandmatch.test",
    name: "Stefan Pavlović",
    gender: "MALE",
    avatar: "men",
    avatarIndex: 6,
    birthYear: 1991,
    city: "Beograd",
    bio: "Bas gitarista i producent. Radim na svom studiju, tražim vokale i saradnike.",
    experienceLevel: "PROFESSIONAL",
    lookingFor: ["STUDIO_RECORDING", "COLLABORATION"],
    availableDays: [1, 2, 5, 6],
    musicEducation: "SELF_TAUGHT",
    commitment: "PROFESSIONAL",
    travelRadius: "INTERNATIONAL",
    instruments: [
      { name: "Bas gitara", skillLevel: "PROFESSIONAL", isPrimary: true },
      { name: "Audio produkcija", skillLevel: "ADVANCED", isPrimary: false },
    ],
    genres: ["funk", "hip-hop", "elektronska"],
  },
  {
    email: "demo-7@bandmatch.test",
    name: "Teodora Lazić",
    gender: "FEMALE",
    avatar: "women",
    avatarIndex: 7,
    birthYear: 1994,
    city: "Novi Sad",
    bio: "Kantautorka, sviram akustičnu gitaru i pišem pesme. Tražim bend za indie zvuk.",
    experienceLevel: "INTERMEDIATE",
    lookingFor: ["BAND", "COLLABORATION"],
    availableDays: [4, 5, 6],
    musicEducation: "PRIVATE_LESSONS",
    commitment: "PART_TIME",
    travelRadius: "REGIONAL",
    instruments: [
      { name: "Akustična gitara", skillLevel: "INTERMEDIATE", isPrimary: true },
      { name: "Vokal", skillLevel: "INTERMEDIATE", isPrimary: false },
    ],
    genres: ["indie", "folk", "pop"],
  },
  {
    email: "demo-8@bandmatch.test",
    name: "Vukašin Jovanović",
    gender: "MALE",
    avatar: "men",
    avatarIndex: 8,
    birthYear: 1988,
    city: "Beograd",
    bio: "Saksofonista, jazz i funk scena. Sviram po klubovima, otvoren za nove projekte i svirke.",
    experienceLevel: "PROFESSIONAL",
    lookingFor: ["GIG", "JAM_SESSION", "BAND"],
    availableDays: [2, 3, 6, 0],
    musicEducation: "CONSERVATORY",
    commitment: "PROFESSIONAL",
    travelRadius: "COUNTRY",
    instruments: [{ name: "Saksofon", skillLevel: "PROFESSIONAL", isPrimary: true }],
    genres: ["jazz", "funk", "soul"],
  },
  {
    email: "demo-9@bandmatch.test",
    name: "Ivana Petrović",
    gender: "FEMALE",
    avatar: "women",
    avatarIndex: 9,
    birthYear: 1997,
    city: "Subotica",
    bio: "DJ i producentkinja elektronske muzike. Tražim vokale za kolaboracije i nastupe.",
    experienceLevel: "ADVANCED",
    lookingFor: ["COLLABORATION", "GIG"],
    availableDays: [5, 6],
    musicEducation: "SELF_TAUGHT",
    commitment: "PART_TIME",
    travelRadius: "REGIONAL",
    instruments: [
      { name: "DJ / Turntables", skillLevel: "ADVANCED", isPrimary: true },
      { name: "Audio produkcija", skillLevel: "INTERMEDIATE", isPrimary: false },
    ],
    genres: ["elektronska", "pop", "hip-hop"],
  },
  {
    email: "demo-10@bandmatch.test",
    name: "Luka Nikolić",
    gender: "MALE",
    avatar: "men",
    avatarIndex: 10,
    birthYear: 1999,
    city: "Niš",
    bio: "Pevač i ritam gitarista. Sviram rok i pop, počinjem ozbiljnije i tražim bend za vežbanje.",
    experienceLevel: "BEGINNER",
    lookingFor: ["BAND", "JAM_SESSION"],
    availableDays: [1, 3, 5, 6],
    musicEducation: "SELF_TAUGHT",
    commitment: "HOBBY",
    travelRadius: "CITY_ONLY",
    instruments: [
      { name: "Akustična gitara", skillLevel: "BEGINNER", isPrimary: true },
      { name: "Vokal", skillLevel: "INTERMEDIATE", isPrimary: false },
    ],
    genres: ["rock", "pop", "indie"],
  },
  {
    email: "demo-11@bandmatch.test",
    name: "Katarina Ristić",
    gender: "FEMALE",
    avatar: "women",
    avatarIndex: 21,
    birthYear: 1996,
    city: "Beograd",
    bio: "Klavijaturistkinja, sviram jazz i funk. Tražim bend i jam sešene tokom nedelje.",
    experienceLevel: "INTERMEDIATE",
    lookingFor: ["BAND", "JAM_SESSION"],
    availableDays: [1, 2, 4],
    musicEducation: "MUSIC_SCHOOL",
    commitment: "PART_TIME",
    travelRadius: "CITY_ONLY",
    instruments: [
      { name: "Sintisajzer", skillLevel: "INTERMEDIATE", isPrimary: true },
      { name: "Klavir", skillLevel: "INTERMEDIATE", isPrimary: false },
    ],
    genres: ["jazz", "funk", "soul"],
  },
  {
    email: "demo-12@bandmatch.test",
    name: "Đorđe Milić",
    gender: "MALE",
    avatar: "men",
    avatarIndex: 22,
    birthYear: 1992,
    city: "Novi Sad",
    bio: "Bas gitarista, sviram rok i metal. Iskusan, tražim ozbiljan bend za svirke i probe.",
    experienceLevel: "ADVANCED",
    lookingFor: ["BAND", "GIG"],
    availableDays: [2, 3, 4, 6],
    musicEducation: "PRIVATE_LESSONS",
    commitment: "PART_TIME",
    travelRadius: "REGIONAL",
    instruments: [{ name: "Bas gitara", skillLevel: "ADVANCED", isPrimary: true }],
    genres: ["rock", "metal", "alternativa"],
  },
  {
    email: "demo-13@bandmatch.test",
    name: "Jovana Simić",
    gender: "FEMALE",
    avatar: "women",
    avatarIndex: 23,
    birthYear: 1999,
    city: "Beograd",
    bio: "Bubnjarka, energična i posvećena. Sviram rok, pank i alternativu. Tražim bend.",
    experienceLevel: "INTERMEDIATE",
    lookingFor: ["BAND", "JAM_SESSION"],
    availableDays: [1, 3, 5, 6],
    musicEducation: "SELF_TAUGHT",
    commitment: "PART_TIME",
    travelRadius: "CITY_ONLY",
    instruments: [{ name: "Bubnjevi", skillLevel: "INTERMEDIATE", isPrimary: true }],
    genres: ["rock", "punk", "alternativa"],
  },
  {
    email: "demo-14@bandmatch.test",
    name: "Filip Đukić",
    gender: "MALE",
    avatar: "men",
    avatarIndex: 24,
    birthYear: 1990,
    city: "Kragujevac",
    bio: "Trubač, jazz i funk. Sviram u duvačkoj sekciji, otvoren za svirke i saradnju.",
    experienceLevel: "ADVANCED",
    lookingFor: ["GIG", "COLLABORATION", "JAM_SESSION"],
    availableDays: [3, 4, 5, 0],
    musicEducation: "UNIVERSITY",
    commitment: "PROFESSIONAL",
    travelRadius: "COUNTRY",
    instruments: [{ name: "Truba", skillLevel: "ADVANCED", isPrimary: true }],
    genres: ["jazz", "funk", "ska"],
  },
  {
    email: "demo-15@bandmatch.test",
    name: "Anđela Tomić",
    gender: "FEMALE",
    avatar: "women",
    avatarIndex: 25,
    birthYear: 1997,
    city: "Niš",
    bio: "Pevačica, R&B i soul. Imam scensko iskustvo, tražim bend i studijske saradnje.",
    experienceLevel: "ADVANCED",
    lookingFor: ["BAND", "STUDIO_RECORDING", "GIG"],
    availableDays: [2, 4, 5, 6],
    musicEducation: "PRIVATE_LESSONS",
    commitment: "PART_TIME",
    travelRadius: "REGIONAL",
    instruments: [{ name: "Vokal", skillLevel: "ADVANCED", isPrimary: true }],
    genres: ["rnb", "soul", "pop"],
  },
];

// ── Showcase slike (royalty-free Unsplash, BEZ ljudi — vizuelno proverene) ──────
// Dodeljuju se po primarnom instrumentu; gde nema direktnog poklapanja koristi se
// neutralan muzički „vibe" snimak (studio/kaseta). Avatari (osobe) su zasebno i
// rodno usklađeni — ove slike su namerno bez ljudi da nema rizika od neslaganja.
const SHOWCASE = {
  elGitara1: "https://images.unsplash.com/photo-1550985616-10810253b84d?w=900&q=80",
  elGitara2: "https://images.unsplash.com/photo-1564186763535-ebb21ef5277f?w=900&q=80",
  elGitara3: "https://images.unsplash.com/photo-1516924962500-2b4b3b99ea02?w=900&q=80",
  akustika: "https://images.unsplash.com/photo-1558098329-a11cff621064?w=900&q=80",
  bubnjevi: "https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=900&q=80",
  klavir: "https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=900&q=80",
  studio: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=900&q=80",
  kaseta: "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=900&q=80",
} as const;

/** Showcase slike po email-u demo korisnika — usklađene sa instrumentom/ulogom. */
const SHOWCASE_BY_EMAIL: Record<string, string[]> = {
  "demo-1@bandmatch.test": [SHOWCASE.studio, SHOWCASE.kaseta], // vokal
  "demo-2@bandmatch.test": [SHOWCASE.elGitara1, SHOWCASE.elGitara3], // el. gitara
  "demo-3@bandmatch.test": [SHOWCASE.klavir, SHOWCASE.studio], // klavir
  "demo-4@bandmatch.test": [SHOWCASE.bubnjevi], // bubnjevi
  "demo-6@bandmatch.test": [SHOWCASE.studio, SHOWCASE.kaseta], // bas/producent
  "demo-7@bandmatch.test": [SHOWCASE.akustika], // akustična
  "demo-8@bandmatch.test": [SHOWCASE.studio, SHOWCASE.kaseta], // saksofon
  "demo-9@bandmatch.test": [SHOWCASE.studio, SHOWCASE.kaseta], // DJ
  "demo-10@bandmatch.test": [SHOWCASE.akustika], // akustična/vokal
  "demo-11@bandmatch.test": [SHOWCASE.klavir], // sintisajzer/klavir
  "demo-12@bandmatch.test": [SHOWCASE.elGitara2, SHOWCASE.elGitara3], // bas gitara
  "demo-13@bandmatch.test": [SHOWCASE.bubnjevi], // bubnjevi
  "demo-15@bandmatch.test": [SHOWCASE.studio, SHOWCASE.kaseta], // vokal
};

export async function seedDemoProfiles(prisma: PrismaClient): Promise<number> {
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
    if (existing) continue;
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

    await prisma.musicianProfile.create({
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
            .map((i) => ({
              instrumentId: instMap[i.name],
              skillLevel: i.skillLevel,
              isPrimary: i.isPrimary,
            })),
        },
        genres: {
          create: d.genres.filter((s) => genreMap[s]).map((s) => ({ genreId: genreMap[s] })),
        },
      },
    });
    created++;
  }
  return created;
}

// ── Helper: map demo emails → user ids ──────────────────────────────────────
async function demoUserIds(prisma: PrismaClient): Promise<Record<string, string>> {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: "@bandmatch.test" } },
    select: { id: true, email: true },
  });
  return Object.fromEntries(users.map((u) => [u.email, u.id]));
}

// ── Showcase media ──────────────────────────────────────────────────────────
/** Kreira showcase IMAGE redove (READY) za demo profile. Preskače korisnike koji već imaju media. */
export async function seedDemoMedia(prisma: PrismaClient): Promise<number> {
  const ids = await demoUserIds(prisma);
  let created = 0;
  for (const [email, urls] of Object.entries(SHOWCASE_BY_EMAIL)) {
    const userId = ids[email];
    if (!userId) continue;
    const existing = await prisma.media.count({ where: { userId } });
    if (existing > 0) continue; // idempotentno
    await prisma.media.createMany({
      data: urls.map((url, i) => ({
        userId,
        type: "IMAGE" as const,
        status: "READY" as const,
        url,
        sortOrder: i,
        featured: i === 0,
      })),
    });
    created += urls.length;
  }
  return created;
}

// ── Bendovi ─────────────────────────────────────────────────────────────────
interface DemoBand {
  name: string;
  bio: string;
  city: string;
  foundedYear: number;
  rehearsalFreq: string;
  hasGigs: boolean;
  createdBy: string; // demo email (ujedno ADMIN)
  members: { email: string; role: "ADMIN" | "MEMBER"; instrument: string }[];
  genres: string[];
  needs: { instrument: string; urgency: "LOW" | "NORMAL" | "HIGH"; description?: string }[];
}

const BANDS: DemoBand[] = [
  {
    name: "Beogradski Ritam",
    bio: "Rok bend iz Beograda, sviramo autorske pesme i obrade. Redovne probe, povremene svirke po gradu.",
    city: "Beograd",
    foundedYear: 2021,
    rehearsalFreq: "2x nedeljno",
    hasGigs: true,
    createdBy: "demo-2@bandmatch.test",
    members: [
      { email: "demo-2@bandmatch.test", role: "ADMIN", instrument: "Električna gitara" },
      { email: "demo-13@bandmatch.test", role: "MEMBER", instrument: "Bubnjevi" },
      { email: "demo-12@bandmatch.test", role: "MEMBER", instrument: "Bas gitara" },
    ],
    genres: ["rock", "blues", "alternativa"],
    needs: [
      {
        instrument: "Vokal",
        urgency: "HIGH",
        description: "Tražimo vokala za autorski materijal.",
      },
      { instrument: "Sintisajzer", urgency: "NORMAL" },
    ],
  },
  {
    name: "Noćna Smena",
    bio: "Funk i jazz kolektiv. Duvačka sekcija, grув i puno improvizacije. Sviramo po klubovima.",
    city: "Beograd",
    foundedYear: 2019,
    rehearsalFreq: "nedeljno",
    hasGigs: true,
    createdBy: "demo-6@bandmatch.test",
    members: [
      { email: "demo-6@bandmatch.test", role: "ADMIN", instrument: "Bas gitara" },
      { email: "demo-8@bandmatch.test", role: "MEMBER", instrument: "Saksofon" },
      { email: "demo-3@bandmatch.test", role: "MEMBER", instrument: "Klavir" },
      { email: "demo-14@bandmatch.test", role: "MEMBER", instrument: "Truba" },
    ],
    genres: ["funk", "jazz", "soul"],
    needs: [{ instrument: "Vokal", urgency: "NORMAL", description: "Soul/funk vokal za nastupe." }],
  },
  {
    name: "Indie Sobe",
    bio: "Indie projekat u nastajanju. Imam pesme i aranžmane, tražim ljude da kompletiramo postavu.",
    city: "Novi Sad",
    foundedYear: 2024,
    rehearsalFreq: "dogovorno",
    hasGigs: false,
    createdBy: "demo-7@bandmatch.test",
    members: [{ email: "demo-7@bandmatch.test", role: "ADMIN", instrument: "Akustična gitara" }],
    genres: ["indie", "folk", "pop"],
    needs: [
      { instrument: "Bubnjevi", urgency: "HIGH" },
      { instrument: "Bas gitara", urgency: "NORMAL" },
      { instrument: "Električna gitara", urgency: "NORMAL" },
    ],
  },
  {
    name: "Elektro Kolektiv",
    bio: "Elektronska produkcija i live nastupi. Spajam house i pop, tražim vokalne saradnje.",
    city: "Subotica",
    foundedYear: 2022,
    rehearsalFreq: "dogovorno",
    hasGigs: true,
    createdBy: "demo-9@bandmatch.test",
    members: [{ email: "demo-9@bandmatch.test", role: "ADMIN", instrument: "DJ / Turntables" }],
    genres: ["elektronska", "pop", "hip-hop"],
    needs: [{ instrument: "Vokal", urgency: "HIGH", description: "Vokal za singlove i nastupe." }],
  },
  {
    name: "Metalik Linija",
    bio: "Metal bend iz Niša. Brzo, glasno i precizno. Tražimo gitaristu i vokala za kompletiranje.",
    city: "Niš",
    foundedYear: 2020,
    rehearsalFreq: "2x nedeljno",
    hasGigs: false,
    createdBy: "demo-4@bandmatch.test",
    members: [
      { email: "demo-4@bandmatch.test", role: "ADMIN", instrument: "Bubnjevi" },
      { email: "demo-12@bandmatch.test", role: "MEMBER", instrument: "Bas gitara" },
    ],
    genres: ["metal", "rock", "punk"],
    needs: [
      { instrument: "Električna gitara", urgency: "HIGH" },
      { instrument: "Vokal", urgency: "NORMAL" },
    ],
  },
];

const cityCoords = cities;

/** Kreira demo bendove sa članovima, žanrovima i potrebama. Idempotentno po imenu benda. */
export async function seedDemoBands(prisma: PrismaClient): Promise<number> {
  const ids = await demoUserIds(prisma);
  const instruments = await prisma.instrument.findMany();
  const genres = await prisma.genre.findMany();
  const instMap = Object.fromEntries(instruments.map((i) => [i.name, i.id]));
  const genreMap = Object.fromEntries(genres.map((g) => [g.slug, g.id]));

  let created = 0;
  for (const b of BANDS) {
    const creatorId = ids[b.createdBy];
    if (!creatorId) continue;
    const exists = await prisma.band.findFirst({ where: { name: b.name } });
    if (exists) continue; // idempotentno
    const coords = cityCoords[b.city] ?? cityCoords.Beograd;

    await prisma.band.create({
      data: {
        name: b.name,
        bio: b.bio,
        city: b.city,
        latitude: coords.lat,
        longitude: coords.lng,
        foundedYear: b.foundedYear,
        rehearsalFreq: b.rehearsalFreq,
        hasGigs: b.hasGigs,
        createdById: creatorId,
        members: {
          create: b.members
            .filter((m) => ids[m.email])
            .map((m) => ({
              userId: ids[m.email],
              role: m.role,
              instrumentId: instMap[m.instrument] ?? null,
            })),
        },
        genres: {
          create: b.genres.filter((s) => genreMap[s]).map((s) => ({ genreId: genreMap[s] })),
        },
        instrumentNeeds: {
          create: b.needs
            .filter((n) => instMap[n.instrument])
            .map((n) => ({
              instrumentId: instMap[n.instrument],
              urgency: n.urgency,
              description: n.description,
            })),
        },
      },
    });
    created++;
  }
  return created;
}

// ── Konverzacije / poruke ────────────────────────────────────────────────────
interface DemoConversation {
  a: string; // demo email
  b: string; // demo email
  messages: { from: "a" | "b"; text: string }[];
}

const CONVERSATIONS: DemoConversation[] = [
  {
    a: "demo-2@bandmatch.test",
    b: "demo-1@bandmatch.test",
    messages: [
      {
        from: "a",
        text: "Ćao Jelena! Tražimo vokala za Beogradski Ritam, sviđa mi se tvoj profil.",
      },
      { from: "b", text: "Hej Marko, hvala! Zvuči zanimljivo — koji žanr svirate?" },
      { from: "a", text: "Rok sa blues primesama, autorski materijal. Probe 2x nedeljno." },
      { from: "b", text: "Super, baš to tražim. Možemo da zakažemo probu?" },
    ],
  },
  {
    a: "demo-9@bandmatch.test",
    b: "demo-15@bandmatch.test",
    messages: [
      {
        from: "a",
        text: "Zdravo Anđela! Radim elektronski singl i tražim soul vokal — jesi za saradnju?",
      },
      { from: "b", text: "Ćao Ivana! Apsolutno, pošalji mi demo pa da čujem pravac." },
      { from: "a", text: "Šaljem večeras. Ako legne, snimamo sledeće nedelje." },
    ],
  },
  {
    a: "demo-7@bandmatch.test",
    b: "demo-4@bandmatch.test",
    messages: [
      { from: "a", text: "Hej Nikola, Indie Sobe hitno tražе bubnjara. Da li bi probao?" },
      { from: "b", text: "Ćao Teodora, zvuči dobro ali ja sviram metal, nisam siguran za indie." },
      { from: "a", text: "Razumem! Ako se predomisliš, vrata su otvorena." },
    ],
  },
  {
    a: "demo-6@bandmatch.test",
    b: "demo-1@bandmatch.test",
    messages: [
      {
        from: "a",
        text: "Jelena, vidim da si i ti u SuperVoice-u. Snimam demo u Pegart studiju, treba mi vokal.",
      },
      { from: "b", text: "Ćao Stefane! Može, koji termin si zakazao?" },
      { from: "a", text: "Subota od 12h. Pošaljem ti matricu do četvrtka." },
      { from: "b", text: "Dogovoreno, vidimo se u studiju!" },
    ],
  },
  {
    a: "demo-15@bandmatch.test",
    b: "demo-3@bandmatch.test",
    messages: [
      { from: "a", text: "Ana, tražim bubnjarku za akustični set u Nišu. Da li putuješ?" },
      { from: "b", text: "Zavisi od datuma, ali Niš mi odgovara. Koji je repertoar?" },
      { from: "a", text: "Soul i malo funka, desetak pesama. Šaljem listu." },
    ],
  },
  {
    a: "demo-13@bandmatch.test",
    b: "demo-2@bandmatch.test",
    messages: [
      { from: "a", text: "Marko, da li Beogradski Ritam još traži bubnjara za svirke?" },
      { from: "b", text: "Trenutno ne, ali javljam ti čim se nešto otvori." },
    ],
  },
];

/**
 * Kreira demo konverzacije sa porukama. Idempotentno po paru korisnika, pa se
 * novi razgovori dodaju i na bazu na kojoj je demo seed već jednom pokrenut.
 */
export async function seedDemoConversations(prisma: PrismaClient): Promise<number> {
  const ids = await demoUserIds(prisma);

  let created = 0;
  for (const [index, c] of CONVERSATIONS.entries()) {
    const aId = ids[c.a];
    const bId = ids[c.b];
    if (!aId || !bId) continue;
    if (await haveConversation(prisma, aId, bId)) continue;
    // Razgovori se raspoređuju unazad kroz poslednjih nekoliko dana.
    const now = new Date(Date.now() - index * 26 * 60 * 60 * 1000);
    await createDemoConversation(prisma, aId, bId, c.messages, now);
    created++;
  }
  return created;
}

/** Klijent ili transakcija: helperi se koriste i van i unutar `$transaction`. */
type Db = PrismaClient | Prisma.TransactionClient;

async function createDemoConversation(
  prisma: Db,
  aId: string,
  bId: string,
  messages: DemoConversation["messages"],
  at: Date,
): Promise<void> {
  const conv = await prisma.conversation.create({
    data: {
      lastMessageAt: at,
      participants: { create: [{ userId: aId }, { userId: bId }] },
    },
  });
  for (const [i, m] of messages.entries()) {
    await prisma.message.create({
      data: {
        conversationId: conv.id,
        senderId: m.from === "a" ? aId : bId,
        content: m.text,
        // razmakni vremena poruka da redosled bude prirodan
        createdAt: new Date(at.getTime() - (messages.length - i) * 60_000),
      },
    });
  }
}

async function haveConversation(prisma: Db, aId: string, bId: string): Promise<boolean> {
  const c = await prisma.conversation.findFirst({
    where: {
      AND: [
        { participants: { some: { userId: aId } } },
        { participants: { some: { userId: bId } } },
      ],
    },
    select: { id: true },
  });
  return Boolean(c);
}

// ── Događaji ──────────────────────────────────────────────────────────────────
interface DemoEvent {
  creator: string; // demo email
  title: string;
  description: string;
  type: "JAM_SESSION" | "REHEARSAL" | "GIG" | "AUDITION" | "WORKSHOP";
  city: string;
  venue: string;
  inDays: number;
  /** Sat početka po lokalnom vremenu servera (TZ=Europe/Belgrade). */
  hour?: number;
  maxAttendees?: number;
  /** Demo korisnici koji dolaze, pored kreatora. */
  going?: string[];
}

const EVENTS: DemoEvent[] = [
  {
    creator: "demo-3@bandmatch.test",
    title: "Jam Session — otvoreno za sve",
    description: "Opušten jam u Beogradu, dođi sa instrumentom. Funk, jazz i sve što legne.",
    type: "JAM_SESSION",
    city: "Beograd",
    venue: "KC Grad",
    inDays: 5,
    maxAttendees: 20,
  },
  {
    creator: "demo-2@bandmatch.test",
    title: "Audicija za vokala — Beogradski Ritam",
    description: "Tražimo vokala za rok bend. Donesi 2 pesme po izboru. Probni termin po dogovoru.",
    type: "AUDITION",
    city: "Beograd",
    venue: "Studio Tonus",
    inDays: 10,
    maxAttendees: 10,
  },
  {
    creator: "demo-6@bandmatch.test",
    title: "Noćna Smena uživo",
    description: "Funk/jazz veče uživo. Duvačka sekcija u punom sastavu. Ulaz slobodan.",
    type: "GIG",
    city: "Beograd",
    venue: "Klub Fest",
    inDays: 14,
  },
  {
    creator: "skola@bandmatch.test",
    title: "Otvoreni čas pevanja u SuperVoice-u",
    description:
      "Besplatan grupni čas za sve nivoe: disanje, zagrevanje i rad na jednoj pesmi. Polaznici škole vode goste kroz čas.",
    type: "WORKSHOP",
    city: "Beograd",
    venue: "SuperVoice & Pegart Studio",
    inDays: 3,
    hour: 18,
    maxAttendees: 15,
    going: [
      "demo-1@bandmatch.test",
      "demo-15@bandmatch.test",
      "demo-6@bandmatch.test",
      "demo-13@bandmatch.test",
    ],
  },
  {
    creator: "demo-6@bandmatch.test",
    title: "Jam polaznika i gostiju",
    description: "Kućni bend iz škole svira, a ti se priključi na par pesama. Pop, soul i funk.",
    type: "JAM_SESSION",
    city: "Beograd",
    venue: "Pegart Studio",
    inDays: 8,
    hour: 20,
    going: ["demo-1@bandmatch.test", "demo-3@bandmatch.test", "demo-2@bandmatch.test"],
  },
  {
    creator: "demo-15@bandmatch.test",
    title: "Akustično veče u Nišu",
    description: "Soul i funk u akustičnom izdanju. Tražimo još jednog gitaristu za dve pesme.",
    type: "GIG",
    city: "Niš",
    venue: "Kafe Galerija",
    inDays: 12,
    hour: 21,
    going: ["demo-3@bandmatch.test"],
  },
];

/** Datum za `inDays` dana od danas u zadatom satu, zaokružen na pun sat. */
function demoEventDate(inDays: number, hour = 20): Date {
  const d = new Date();
  d.setDate(d.getDate() + inDays);
  d.setHours(hour, 0, 0, 0);
  return d;
}

/**
 * Kreira nadolazeće demo događaje. Idempotentno po (naslov + kreator). Događaj
 * koji je u međuvremenu prošao pomera se ponovo u budućnost, da demo ne
 * prikazuje praznu listu nedeljama posle prvog seed-a.
 */
export async function seedDemoEvents(prisma: PrismaClient): Promise<number> {
  const ids = await demoUserIds(prisma);
  let created = 0;
  for (const e of EVENTS) {
    const creatorId = ids[e.creator];
    if (!creatorId) continue;
    const startsAt = demoEventDate(e.inDays, e.hour);
    const going = (e.going ?? []).map((email) => ids[email]).filter(Boolean);
    const exists = await prisma.event.findFirst({
      where: { title: e.title, creatorId },
      select: { id: true, startsAt: true },
    });
    if (exists) {
      if (exists.startsAt < new Date()) {
        await prisma.event.update({
          where: { id: exists.id },
          data: { startsAt, cancelledAt: null },
        });
        created++;
      }
      continue;
    }
    const coords = cityCoords[e.city] ?? cityCoords.Beograd;
    await prisma.event.create({
      data: {
        creatorId,
        title: e.title,
        description: e.description,
        type: e.type,
        city: e.city,
        venue: e.venue,
        latitude: coords.lat,
        longitude: coords.lng,
        startsAt,
        maxAttendees: e.maxAttendees ?? null,
        rsvps: {
          create: [creatorId, ...going].map((userId) => ({ userId, status: "GOING" as const })),
        },
      },
    });
    created++;
  }
  return created;
}

// ── Škola: osoblje i verifikovani polaznici ─────────────────────────────────
export const DEMO_SCHOOL_STAFF_EMAIL = "skola@bandmatch.test";
const DEMO_SCHOOL_SLUG = "supervoice";

// Kodovi su već iskorišćeni, pa ne mogu da posluže nikome drugom. Format i
// alfabet prate lib/schools.ts (bez 0, 1, I, L, O).
const SCHOOL_STUDENTS: { email: string; program: string; code: string; daysAgo: number }[] = [
  { email: "demo-1@bandmatch.test", program: "Pop pevanje", code: "SVDM-PP2A", daysAgo: 64 },
  {
    email: "demo-15@bandmatch.test",
    program: "Soul i R&B pevanje",
    code: "SVDM-SR3B",
    daysAgo: 41,
  },
  { email: "demo-6@bandmatch.test", program: "Audio produkcija", code: "SVDM-AP4C", daysAgo: 29 },
  { email: "demo-13@bandmatch.test", program: "Rok pevanje", code: "SVDM-RP5D", daysAgo: 12 },
  { email: "demo-9@bandmatch.test", program: "Audio produkcija", code: "SVDM-AP6E", daysAgo: 5 },
];

/**
 * Demo nalog osoblja SuperVoice-a i polaznici sa bedžom škole. Idempotentno:
 * nalog po email-u, verifikacija po korisniku.
 */
export async function seedDemoSchool(prisma: PrismaClient): Promise<number> {
  const school = await prisma.schoolPartner.findUnique({
    where: { slug: DEMO_SCHOOL_SLUG },
    select: { id: true },
  });
  if (!school) return 0;

  let created = 0;
  const staff = await prisma.user.findUnique({
    where: { email: DEMO_SCHOOL_STAFF_EMAIL },
    select: { id: true, staffSchoolId: true },
  });
  if (!staff) {
    await prisma.user.create({
      data: {
        email: DEMO_SCHOOL_STAFF_EMAIL,
        name: "SuperVoice tim",
        passwordHash: await bcrypt.hash("Demo123!", 10),
        emailVerified: new Date(),
        staffSchoolId: school.id,
      },
    });
    created++;
  } else if (!staff.staffSchoolId) {
    await prisma.user.update({ where: { id: staff.id }, data: { staffSchoolId: school.id } });
  }

  const ids = await demoUserIds(prisma);
  for (const st of SCHOOL_STUDENTS) {
    const userId = ids[st.email];
    if (!userId) continue;
    const verified = await prisma.schoolVerification.findUnique({ where: { userId } });
    if (verified) continue;
    const at = new Date(Date.now() - st.daysAgo * 24 * 60 * 60 * 1000);
    await prisma.$transaction([
      prisma.schoolCode.upsert({
        where: { code: st.code },
        update: {},
        create: {
          code: st.code,
          schoolId: school.id,
          program: st.program,
          createdAt: at,
          usedAt: at,
          usedById: userId,
        },
      }),
      prisma.schoolVerification.create({
        data: { userId, schoolId: school.id, code: st.code, program: st.program, verifiedAt: at },
      }),
    ]);
    created++;
  }
  return created;
}

/**
 * Raspoređuje datume registracije demo naloga kroz poslednjih desetak nedelja,
 * da grafikon rasta u analitici ne bude jedan stubac. Menja samo
 * @bandmatch.test naloge.
 */
export async function spreadDemoSignups(prisma: PrismaClient): Promise<number> {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: "@bandmatch.test" }, staffSchoolId: null },
    select: { id: true, email: true },
    orderBy: { email: "asc" },
  });
  const day = 24 * 60 * 60 * 1000;
  await prisma.$transaction(
    users.map((u, i) =>
      prisma.user.update({
        where: { id: u.id },
        data: {
          createdAt: new Date(Date.now() - (70 - ((i * 37) % 68)) * day),
          lastActiveAt: new Date(Date.now() - (i % 5) * day),
        },
      }),
    ),
  );
  return users.length;
}

// ── Sačuvani profili ─────────────────────────────────────────────────────────
// Glavna demo persona (Jelena) ima nekoliko sačuvanih muzičara, da stranica
// „Sačuvano“ ne bude prazna na demou.
const SAVED: { saver: string; saved: string[] }[] = [
  {
    saver: "demo-1@bandmatch.test",
    saved: ["demo-6@bandmatch.test", "demo-3@bandmatch.test", "demo-2@bandmatch.test"],
  },
];

export async function seedDemoSaved(prisma: PrismaClient): Promise<number> {
  const ids = await demoUserIds(prisma);
  const rows = SAVED.flatMap(({ saver, saved }) =>
    saved
      .filter((email) => ids[saver] && ids[email])
      .map((email) => ({ saverId: ids[saver], savedId: ids[email] })),
  );
  const res = await prisma.savedProfile.createMany({ data: rows, skipDuplicates: true });
  return res.count;
}

// ── Obaveštenja ──────────────────────────────────────────────────────────────
/**
 * Nekoliko obaveštenja za glavnu demo personu (Jelena), vezanih za stvarne
 * demo podatke: razgovor, događaj škole i verifikaciju. Samo ako ih još nema.
 */
export async function seedDemoNotifications(prisma: PrismaClient): Promise<number> {
  const ids = await demoUserIds(prisma);
  const jelena = ids["demo-1@bandmatch.test"];
  const stefan = ids["demo-6@bandmatch.test"];
  if (!jelena) return 0;
  if ((await prisma.notification.count({ where: { userId: jelena } })) > 0) return 0;

  const [conversation, schoolEvent, school] = await Promise.all([
    stefan
      ? prisma.conversation.findFirst({
          where: {
            AND: [
              { participants: { some: { userId: jelena } } },
              { participants: { some: { userId: stefan } } },
            ],
          },
          select: { id: true },
        })
      : null,
    prisma.event.findFirst({
      where: { title: "Otvoreni čas pevanja u SuperVoice-u" },
      select: { id: true },
    }),
    prisma.schoolVerification.findUnique({
      where: { userId: jelena },
      select: { verifiedAt: true, school: { select: { name: true } } },
    }),
  ]);

  const hour = 60 * 60 * 1000;
  const rows = [
    conversation && {
      userId: jelena,
      type: "NEW_MESSAGE" as const,
      title: "Nova poruka — Stefan Pavlović",
      body: "Dogovoreno, vidimo se u studiju!",
      link: `/poruke/${conversation.id}`,
      createdAt: new Date(Date.now() - 2 * hour),
    },
    schoolEvent && {
      userId: jelena,
      type: "EVENT_REMINDER" as const,
      title: "Uskoro: Otvoreni čas pevanja u SuperVoice-u",
      body: "Prijavila si se da dolaziš. Vidimo se u studiju!",
      link: `/dogadjaji/${schoolEvent.id}`,
      createdAt: new Date(Date.now() - 20 * hour),
    },
    school && {
      userId: jelena,
      type: "SCHOOL_VERIFIED" as const,
      title: `Verifikacija uspešna — ${school.school.name}`,
      body: "Tvoj profil je sada verifikovan. Bedž je dodat.",
      link: `/profil/${jelena}`,
      read: true,
      createdAt: school.verifiedAt,
    },
  ].filter((r): r is NonNullable<typeof r> => Boolean(r));

  const res = await prisma.notification.createMany({ data: rows });
  return res.count;
}

// ── Gosti demoa (iz env-a DEMO_GUESTS, prava imena nisu u repou) ─────────────
const GUEST_ROLES: Record<
  DemoGuest["role"],
  {
    instrument: string;
    level: Exp;
    genres: string[];
    lookingFor: Look[];
    education: Demo["musicEducation"];
    commitment: Demo["commitment"];
    /** Showcase slike (bez ljudi), da dashboard ne traži dopunu profila. */
    showcase: string[];
    /** Demo muzičar koji gostu piše prvi, da gost odmah ima nešto u porukama. */
    writer: string;
    message: string;
  }
> = {
  VOCAL: {
    instrument: "Vokal",
    level: "PROFESSIONAL",
    genres: ["pop", "soul"],
    lookingFor: ["BAND", "TEACHING"],
    education: "PRIVATE_LESSONS",
    commitment: "PROFESSIONAL",
    showcase: [SHOWCASE.studio, SHOWCASE.kaseta],
    writer: "demo-2@bandmatch.test",
    message:
      "Zdravo! Beogradski Ritam traži vokal za autorski materijal i svirke po Beogradu. Video sam tvoj profil, imaš li vremena za jednu probu?",
  },
  GUITAR: {
    instrument: "Električna gitara",
    level: "PROFESSIONAL",
    genres: ["rock", "pop"],
    lookingFor: ["BAND", "STUDIO_RECORDING"],
    education: "PRIVATE_LESSONS",
    commitment: "PROFESSIONAL",
    showcase: [SHOWCASE.elGitara1, SHOWCASE.akustika],
    writer: "demo-4@bandmatch.test",
    message:
      "Ćao! Bubnjar sam, sastavljam rok postavu i fali nam gitarista sa iskustvom. Da se čujemo ove nedelje?",
  },
  BEGINNER_DRUMS: {
    instrument: "Bubnjevi",
    level: "BEGINNER",
    genres: ["rock"],
    lookingFor: ["JAM_SESSION"],
    education: "SELF_TAUGHT",
    commitment: "HOBBY",
    showcase: [SHOWCASE.bubnjevi],
    writer: "demo-13@bandmatch.test",
    message:
      "Vidim da tek počinješ sa bubnjevima. Dođi na jam polaznika u Pegart Studiju, niko ne gleda u ritam!",
  },
};

const GUEST_EVENT_TITLE = "Jam polaznika i gostiju";

/**
 * Pravi naloge za goste demoa: profil po ulozi, jedna dolazna poruka od demo
 * muzičara i dolazak na jam polaznika. Postojeći nalog se ne dira (idempotentno).
 */
export async function seedDemoGuests(prisma: PrismaClient, guests: DemoGuest[]): Promise<number> {
  if (guests.length === 0) return 0;
  await ensureReferenceData(prisma);
  const [genres, instruments, ids] = await Promise.all([
    prisma.genre.findMany(),
    prisma.instrument.findMany(),
    demoUserIds(prisma),
  ]);
  const genreMap = Object.fromEntries(genres.map((g) => [g.slug, g.id]));
  const instMap = Object.fromEntries(instruments.map((i) => [i.name, i.id]));
  const event = await prisma.event.findFirst({
    where: { title: GUEST_EVENT_TITLE, creatorId: { in: Object.values(ids) } },
    select: { id: true },
  });

  let created = 0;
  for (const g of guests) {
    if (await prisma.user.findUnique({ where: { email: g.email }, select: { id: true } })) continue;
    const role = GUEST_ROLES[g.role];
    const coords = cities[g.city] ?? cities.Beograd;
    const passwordHash = await bcrypt.hash(g.password, 10);
    // Sve ili ništa: polovično napravljen gost bi se pri sledećem seedu preskočio
    // („već postoji“) i ostao bez profila, poruke i dolaska.
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: g.email,
          name: g.name,
          passwordHash,
          emailVerified: new Date(),
          image: g.image ?? null,
          gender: g.gender,
        },
      });
      await tx.musicianProfile.create({
        data: {
          userId: user.id,
          bio: g.bio,
          experienceLevel: role.level,
          city: g.city,
          latitude: coords.lat,
          longitude: coords.lng,
          lookingFor: role.lookingFor,
          availableDays: [],
          musicEducation: role.education,
          commitment: role.commitment,
          travelRadius: "CITY_ONLY",
          youtubeUrl: g.youtubeUrl ?? null,
          youtubePublic: true,
          onboardingCompletedAt: new Date(),
          instruments: instMap[role.instrument]
            ? {
                create: [
                  {
                    instrumentId: instMap[role.instrument],
                    skillLevel: role.level,
                    isPrimary: true,
                  },
                ],
              }
            : undefined,
          genres: {
            create: role.genres.filter((s) => genreMap[s]).map((s) => ({ genreId: genreMap[s] })),
          },
        },
      });
      await tx.media.createMany({
        data: role.showcase.map((url, i) => ({
          userId: user.id,
          type: "IMAGE" as const,
          status: "READY" as const,
          url,
          sortOrder: i,
          featured: i === 0,
        })),
      });
      const writerId = ids[role.writer];
      if (writerId && !(await haveConversation(tx, writerId, user.id))) {
        await createDemoConversation(
          tx,
          writerId,
          user.id,
          [{ from: "a", text: role.message }],
          new Date(Date.now() - 2 * 60 * 60 * 1000),
        );
      }
      if (event) {
        await tx.eventRSVP.create({
          data: { eventId: event.id, userId: user.id, status: "GOING" },
        });
      }
    });
    created++;
  }
  return created;
}

// ── Orkestrator ───────────────────────────────────────────────────────────────
/** Pun demo seed: profili → media → bendovi → konverzacije → događaji → škola. Sve idempotentno. */
export async function seedDemoAll(prisma: PrismaClient): Promise<{
  profiles: number;
  media: number;
  bands: number;
  conversations: number;
  events: number;
  school: number;
  guests: number;
}> {
  const profiles = await seedDemoProfiles(prisma);
  const media = await seedDemoMedia(prisma);
  const bands = await seedDemoBands(prisma);
  const conversations = await seedDemoConversations(prisma);
  // Škola pre događaja: nalog osoblja je organizator događaja škole.
  const school = await seedDemoSchool(prisma);
  const events = await seedDemoEvents(prisma);
  // Gosti posle događaja: dobijaju dolazak na jam polaznika.
  const parsed = parseDemoGuests(process.env.DEMO_GUESTS);
  for (const e of parsed.errors) console.warn("[seed-demo] gost preskočen:", e);
  const guests = await seedDemoGuests(prisma, parsed.guests);
  await seedDemoSaved(prisma);
  await seedDemoNotifications(prisma);
  await spreadDemoSignups(prisma);
  return { profiles, media, bands, conversations, events, school, guests };
}

// ── Brisanje demo podataka ─────────────────────────────────────────────────────
/**
 * Briše SVE demo naloge (email koji se završava na @bandmatch.test) sa svim
 * povezanim podacima. Pravi korisnici ostaju netaknuti. Koristi ga CLI skripta
 * (prisma/unseed-demo.ts) i boot hook (UNSEED_DEMO=true).
 */
export async function unseedDemo(prisma: PrismaClient): Promise<number> {
  const targets = await prisma.user.findMany({
    where: { email: { endsWith: "@bandmatch.test" } },
    select: { id: true },
  });
  if (targets.length === 0) return 0;
  const ids = targets.map((t) => t.id);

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
  // Demo kodovi škole (iskorišćeni od demo polaznika) i njihove verifikacije.
  await prisma.schoolCode.deleteMany({ where: { usedById: { in: ids } } });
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
  return res.count;
}
