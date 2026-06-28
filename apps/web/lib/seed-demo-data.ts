import type { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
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
];

/** Kreira demo konverzacije sa porukama. Idempotentno (preskače ako demo poruke već postoje). */
export async function seedDemoConversations(prisma: PrismaClient): Promise<number> {
  const ids = await demoUserIds(prisma);
  const demoIds = Object.values(ids);
  const alreadySeeded = await prisma.message.count({ where: { senderId: { in: demoIds } } });
  if (alreadySeeded > 0) return 0; // idempotentno

  let created = 0;
  for (const c of CONVERSATIONS) {
    const aId = ids[c.a];
    const bId = ids[c.b];
    if (!aId || !bId) continue;
    const now = new Date();
    const conv = await prisma.conversation.create({
      data: {
        lastMessageAt: now,
        participants: { create: [{ userId: aId }, { userId: bId }] },
      },
    });
    let i = 0;
    for (const m of c.messages) {
      await prisma.message.create({
        data: {
          conversationId: conv.id,
          senderId: m.from === "a" ? aId : bId,
          content: m.text,
          // razmakni vremena poruka da redosled bude prirodan
          createdAt: new Date(now.getTime() - (c.messages.length - i) * 60_000),
        },
      });
      i++;
    }
    created++;
  }
  return created;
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
  maxAttendees?: number;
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
];

/** Kreira nadolazeće demo događaje. Idempotentno po (naslov + kreator). */
export async function seedDemoEvents(prisma: PrismaClient): Promise<number> {
  const ids = await demoUserIds(prisma);
  let created = 0;
  for (const e of EVENTS) {
    const creatorId = ids[e.creator];
    if (!creatorId) continue;
    const exists = await prisma.event.findFirst({ where: { title: e.title, creatorId } });
    if (exists) continue;
    const coords = cityCoords[e.city] ?? cityCoords.Beograd;
    const startsAt = new Date(Date.now() + e.inDays * 24 * 60 * 60 * 1000);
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
        rsvps: { create: [{ userId: creatorId, status: "GOING" }] },
      },
    });
    created++;
  }
  return created;
}

// ── Orkestrator ───────────────────────────────────────────────────────────────
/** Pun demo seed: profili → media → bendovi → konverzacije → događaji. Sve idempotentno. */
export async function seedDemoAll(prisma: PrismaClient): Promise<{
  profiles: number;
  media: number;
  bands: number;
  conversations: number;
  events: number;
}> {
  const profiles = await seedDemoProfiles(prisma);
  const media = await seedDemoMedia(prisma);
  const bands = await seedDemoBands(prisma);
  const conversations = await seedDemoConversations(prisma);
  const events = await seedDemoEvents(prisma);
  return { profiles, media, bands, conversations, events };
}
