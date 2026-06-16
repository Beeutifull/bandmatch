import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import dotenv from "dotenv";

// Load .env from the web app root (where this script runs from)
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../.env.local"), override: true });

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

/** Download avatar from randomuser.me, save to uploads/avatars, return local URL */
async function downloadAvatar(gender: "men" | "women", index: number): Promise<string> {
  const url = `https://randomuser.me/api/portraits/${gender}/${index}.jpg`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download avatar: ${url}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const fileName = `${randomUUID()}.jpg`;
  const dir = path.join(process.cwd(), "uploads", "avatars");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, fileName), buffer);
  return `/api/uploads/avatars/${fileName}`;
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const adapter = new PrismaPg({ connectionString });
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
  { name: "Vokal", icon: "🎤", category: "Vokali" },
  { name: "Prateći vokal", icon: "🎤", category: "Vokali" },
  { name: "Električna gitara", icon: "🎸", category: "Gitare" },
  { name: "Akustična gitara", icon: "🎸", category: "Gitare" },
  { name: "Bas gitara", icon: "🎸", category: "Gitare" },
  { name: "Bubnjevi", icon: "🥁", category: "Udaraljke" },
  { name: "Perkusije", icon: "🥁", category: "Udaraljke" },
  { name: "Klavir", icon: "🎹", category: "Klavijature" },
  { name: "Sintisajzer", icon: "🎹", category: "Klavijature" },
  { name: "Orgulje", icon: "🎹", category: "Klavijature" },
  { name: "Harmonika", icon: "🪗", category: "Klavijature" },
  { name: "Violina", icon: "🎻", category: "Gudački" },
  { name: "Viola", icon: "🎻", category: "Gudački" },
  { name: "Violončelo", icon: "🎻", category: "Gudački" },
  { name: "Kontrabas", icon: "🎻", category: "Gudački" },
  { name: "Saksofon", icon: "🎷", category: "Duvački" },
  { name: "Truba", icon: "🎺", category: "Duvački" },
  { name: "Trombon", icon: "🎺", category: "Duvački" },
  { name: "Flauta", icon: "🪈", category: "Duvački" },
  { name: "Klarinet", icon: "🎵", category: "Duvački" },
  { name: "DJ / Turntables", icon: "🎛️", category: "Elektronika" },
  { name: "Audio produkcija", icon: "🎚️", category: "Elektronika" },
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
  for (const genre of genres) {
    await prisma.genre.upsert({
      where: { slug: genre.slug },
      update: {},
      create: genre,
    });
  }
  for (const instrument of instruments) {
    await prisma.instrument.upsert({
      where: { name: instrument.name },
      update: { icon: instrument.icon, category: instrument.category },
      create: instrument,
    });
  }
  for (const school of schoolPartners) {
    await prisma.schoolPartner.upsert({
      where: { slug: school.slug },
      update: {},
      create: school,
    });
  }

  const allGenres = await prisma.genre.findMany();
  const allInstruments = await prisma.instrument.findMany();
  const genreMap = Object.fromEntries(allGenres.map((g) => [g.slug, g.id]));
  const instrumentMap = Object.fromEntries(allInstruments.map((i) => [i.name, i.id]));

  const supervoice = await prisma.schoolPartner.findUnique({ where: { slug: "supervoice" } });
  const demoHash = await bcrypt.hash("Demo123!", 12);

  // City coordinates
  const cities = {
    Beograd: { lat: 44.787, lng: 20.457 },
    "Novi Sad": { lat: 45.267, lng: 19.833 },
    Niš: { lat: 43.321, lng: 21.896 },
    Kragujevac: { lat: 44.012, lng: 20.926 },
    Subotica: { lat: 46.1, lng: 19.667 },
  } as const;

  type CityName = keyof typeof cities;

  // ---------- 15 Musicians ----------

  const musicians: Array<{
    email: string;
    name: string;
    city: CityName;
    bio: string;
    experienceLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";
    lookingFor: Array<
      "BAND" | "JAM_SESSION" | "STUDIO_RECORDING" | "TEACHING" | "GIG" | "COLLABORATION"
    >;
    availableDays: number[];
    instruments: Array<{
      name: string;
      skillLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";
      isPrimary: boolean;
    }>;
    genres: string[];
    verified?: boolean;
  }> = [
    // 3 vocalists
    {
      email: "demo1@bandmatch.test",
      name: "Milica Petrović",
      city: "Beograd",
      bio: "Pevačica sa 8 godina iskustva u pop i soul muzici. Završila sam SuperVoice školu pevanja i nastupam na beogradskim scenama.",
      experienceLevel: "ADVANCED",
      lookingFor: ["BAND", "GIG", "STUDIO_RECORDING"],
      availableDays: [1, 3, 5, 6],
      instruments: [{ name: "Vokal", skillLevel: "ADVANCED", isPrimary: true }],
      genres: ["pop", "soul", "rnb"],
      verified: true,
    },
    {
      email: "demo2@bandmatch.test",
      name: "Nikola Jovanović",
      city: "Novi Sad",
      bio: "Rock vokal sa iskustvom u bend radu. Inspirišu me bendovi poput Partibrejkersa i Foo Fighters. Tražim ozbiljan bend.",
      experienceLevel: "INTERMEDIATE",
      lookingFor: ["BAND", "JAM_SESSION"],
      availableDays: [2, 4, 6, 0],
      instruments: [{ name: "Vokal", skillLevel: "INTERMEDIATE", isPrimary: true }],
      genres: ["rock", "alternativa", "punk"],
    },
    {
      email: "demo3@bandmatch.test",
      name: "Ana Đorđević",
      city: "Beograd",
      bio: "Jazz pevačica sa klasičnim muzičkim obrazovanjem. Nastupam u jazz klubovima i radim studijske sesije za reklame i filmsku muziku.",
      experienceLevel: "PROFESSIONAL",
      lookingFor: ["GIG", "STUDIO_RECORDING", "COLLABORATION"],
      availableDays: [1, 2, 3, 4, 5],
      instruments: [
        { name: "Vokal", skillLevel: "PROFESSIONAL", isPrimary: true },
        { name: "Klavir", skillLevel: "INTERMEDIATE", isPrimary: false },
      ],
      genres: ["jazz", "soul", "blues"],
      verified: true,
    },
    // 2 guitarists
    {
      email: "demo4@bandmatch.test",
      name: "Stefan Milosavljević",
      city: "Niš",
      bio: "Električna gitara mi je život već 12 godina. Sviram u dva benda u Nišu i volim sve od bluza do metala. Imam kućni studio.",
      experienceLevel: "PROFESSIONAL",
      lookingFor: ["BAND", "JAM_SESSION", "STUDIO_RECORDING"],
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      instruments: [
        { name: "Električna gitara", skillLevel: "PROFESSIONAL", isPrimary: true },
        { name: "Akustična gitara", skillLevel: "ADVANCED", isPrimary: false },
      ],
      genres: ["rock", "blues", "metal"],
      verified: true,
    },
    {
      email: "demo5@bandmatch.test",
      name: "Jelena Nikolić",
      city: "Kragujevac",
      bio: "Akustična gitara i fingerstyle su moja specijalnost. Sviram na uličnim nastupima i tražim muzičare za akustični projekat.",
      experienceLevel: "INTERMEDIATE",
      lookingFor: ["COLLABORATION", "JAM_SESSION"],
      availableDays: [5, 6, 0],
      instruments: [{ name: "Akustična gitara", skillLevel: "INTERMEDIATE", isPrimary: true }],
      genres: ["folk", "indie", "pop"],
    },
    // 2 bassists
    {
      email: "demo6@bandmatch.test",
      name: "Marko Todorović",
      city: "Beograd",
      bio: "Basista sa 6 godina iskustva u funk i rock bendovima. Slap tehnika mi je jača strana. Tražim aktivan bend sa nastupima.",
      experienceLevel: "ADVANCED",
      lookingFor: ["BAND", "GIG"],
      availableDays: [2, 4, 5, 6],
      instruments: [{ name: "Bas gitara", skillLevel: "ADVANCED", isPrimary: true }],
      genres: ["funk", "rock", "jazz"],
    },
    {
      email: "demo7@bandmatch.test",
      name: "Luka Ilić",
      city: "Novi Sad",
      bio: "Počeo sam sa bas gitarom pre dve godine i tražim ljude za vežbanje. Volim punk i indie muziku, učim brzo.",
      experienceLevel: "BEGINNER",
      lookingFor: ["BAND", "JAM_SESSION"],
      availableDays: [0, 5, 6],
      instruments: [{ name: "Bas gitara", skillLevel: "BEGINNER", isPrimary: true }],
      genres: ["punk", "indie", "rock"],
    },
    // 2 drummers
    {
      email: "demo8@bandmatch.test",
      name: "Đorđe Stanković",
      city: "Beograd",
      bio: "Bubnjar sa 10 godina iskustva, završio Berklee online kurs. Sviram u session bandu i tražim dodatne projekte.",
      experienceLevel: "PROFESSIONAL",
      lookingFor: ["BAND", "GIG", "STUDIO_RECORDING"],
      availableDays: [1, 3, 5, 6, 0],
      instruments: [
        { name: "Bubnjevi", skillLevel: "PROFESSIONAL", isPrimary: true },
        { name: "Perkusije", skillLevel: "ADVANCED", isPrimary: false },
      ],
      genres: ["rock", "funk", "jazz", "pop"],
      verified: true,
    },
    {
      email: "demo9@bandmatch.test",
      name: "Nemanja Pavlović",
      city: "Subotica",
      bio: "Bubnjar u lokalnom metal bendu, tražim side projekte. Dvostruka pedalka i blast beat su mi specijalnost.",
      experienceLevel: "ADVANCED",
      lookingFor: ["BAND", "JAM_SESSION"],
      availableDays: [3, 4, 5, 6],
      instruments: [{ name: "Bubnjevi", skillLevel: "ADVANCED", isPrimary: true }],
      genres: ["metal", "rock", "punk"],
    },
    // 2 keyboard players
    {
      email: "demo10@bandmatch.test",
      name: "Ivana Marković",
      city: "Beograd",
      bio: "Klavijaturistkinja sa muzičkom školom iza sebe. Sviram klavir i sintisajzer, volim da eksperimentišem sa zvukom.",
      experienceLevel: "ADVANCED",
      lookingFor: ["BAND", "COLLABORATION", "STUDIO_RECORDING"],
      availableDays: [1, 2, 4, 6],
      instruments: [
        { name: "Klavir", skillLevel: "ADVANCED", isPrimary: true },
        { name: "Sintisajzer", skillLevel: "INTERMEDIATE", isPrimary: false },
      ],
      genres: ["pop", "jazz", "elektronska"],
    },
    {
      email: "demo11@bandmatch.test",
      name: "Petar Simić",
      city: "Niš",
      bio: "Orguljaš i klavijaturista, specijalizovan za hammond zvuk. Tražim blues ili soul bend za redovne nastupe.",
      experienceLevel: "INTERMEDIATE",
      lookingFor: ["BAND", "GIG"],
      availableDays: [5, 6, 0],
      instruments: [
        { name: "Orgulje", skillLevel: "INTERMEDIATE", isPrimary: true },
        { name: "Klavir", skillLevel: "INTERMEDIATE", isPrimary: false },
      ],
      genres: ["blues", "soul", "rock"],
    },
    // 1 saxophonist
    {
      email: "demo12@bandmatch.test",
      name: "Milan Ristić",
      city: "Beograd",
      bio: "Saksofonista sa 15 godina iskustva u jazz i funk sastavima. Redovno nastupam u Bitef teatru i Guarnerius klubu.",
      experienceLevel: "PROFESSIONAL",
      lookingFor: ["GIG", "STUDIO_RECORDING", "COLLABORATION"],
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      instruments: [{ name: "Saksofon", skillLevel: "PROFESSIONAL", isPrimary: true }],
      genres: ["jazz", "funk", "soul"],
      verified: true,
    },
    // 1 violinist
    {
      email: "demo13@bandmatch.test",
      name: "Teodora Živković",
      city: "Novi Sad",
      bio: "Violinistkinja sa klasičnim obrazovanjem koja želi da pređe u crossover projekte. Volim etno i world music fuzije.",
      experienceLevel: "ADVANCED",
      lookingFor: ["COLLABORATION", "BAND"],
      availableDays: [2, 3, 5, 6],
      instruments: [{ name: "Violina", skillLevel: "ADVANCED", isPrimary: true }],
      genres: ["klasicna", "etno", "folk"],
    },
    // 1 DJ
    {
      email: "demo14@bandmatch.test",
      name: "Aleksandar Kovačević",
      city: "Beograd",
      bio: "DJ i producent elektronske muzike sa 5 godina iskustva. Nastupam u klubovima u Beogradu i tražim vokale za saradnju.",
      experienceLevel: "INTERMEDIATE",
      lookingFor: ["COLLABORATION", "GIG"],
      availableDays: [4, 5, 6, 0],
      instruments: [{ name: "DJ / Turntables", skillLevel: "INTERMEDIATE", isPrimary: true }],
      genres: ["elektronska", "hip-hop"],
    },
    // 1 audio producer
    {
      email: "demo15@bandmatch.test",
      name: "Vuk Popović",
      city: "Beograd",
      bio: "Audio producent sa kućnim studiom u centru Beograda. Radim produkciju za indie i hip-hop izvođače. Završio Pegart školu produkcije.",
      experienceLevel: "ADVANCED",
      lookingFor: ["COLLABORATION", "STUDIO_RECORDING"],
      availableDays: [0, 1, 2, 3, 4, 5, 6],
      instruments: [{ name: "Audio produkcija", skillLevel: "ADVANCED", isPrimary: true }],
      genres: ["hip-hop", "indie", "elektronska", "pop"],
    },
  ];

  // Extra data per demo user (gender, avatar, birthYear, education etc.)
  const extraData: Array<{
    gender: "MALE" | "FEMALE";
    avatarGender: "men" | "women";
    avatarIndex: number;
    birthYear: number;
    musicEducation: "SELF_TAUGHT" | "MUSIC_SCHOOL" | "UNIVERSITY" | "CONSERVATORY" | "PRIVATE_LESSONS";
    commitment: "HOBBY" | "PART_TIME" | "PROFESSIONAL";
    travelRadius: "CITY_ONLY" | "REGIONAL" | "COUNTRY" | "INTERNATIONAL";
  }> = [
    { gender: "FEMALE", avatarGender: "women", avatarIndex: 1, birthYear: 1996, musicEducation: "MUSIC_SCHOOL", commitment: "PART_TIME", travelRadius: "REGIONAL" },
    { gender: "MALE", avatarGender: "men", avatarIndex: 2, birthYear: 1994, musicEducation: "SELF_TAUGHT", commitment: "HOBBY", travelRadius: "CITY_ONLY" },
    { gender: "FEMALE", avatarGender: "women", avatarIndex: 3, birthYear: 1990, musicEducation: "CONSERVATORY", commitment: "PROFESSIONAL", travelRadius: "COUNTRY" },
    { gender: "MALE", avatarGender: "men", avatarIndex: 4, birthYear: 1998, musicEducation: "SELF_TAUGHT", commitment: "PART_TIME", travelRadius: "REGIONAL" },
    { gender: "MALE", avatarGender: "men", avatarIndex: 5, birthYear: 1985, musicEducation: "MUSIC_SCHOOL", commitment: "PROFESSIONAL", travelRadius: "INTERNATIONAL" },
    { gender: "MALE", avatarGender: "men", avatarIndex: 6, birthYear: 2000, musicEducation: "PRIVATE_LESSONS", commitment: "HOBBY", travelRadius: "CITY_ONLY" },
    { gender: "FEMALE", avatarGender: "women", avatarIndex: 7, birthYear: 1992, musicEducation: "UNIVERSITY", commitment: "PROFESSIONAL", travelRadius: "COUNTRY" },
    { gender: "MALE", avatarGender: "men", avatarIndex: 8, birthYear: 1988, musicEducation: "SELF_TAUGHT", commitment: "PART_TIME", travelRadius: "REGIONAL" },
    { gender: "FEMALE", avatarGender: "women", avatarIndex: 9, birthYear: 1997, musicEducation: "MUSIC_SCHOOL", commitment: "HOBBY", travelRadius: "REGIONAL" },
    { gender: "MALE", avatarGender: "men", avatarIndex: 10, birthYear: 1993, musicEducation: "SELF_TAUGHT", commitment: "PART_TIME", travelRadius: "CITY_ONLY" },
    { gender: "MALE", avatarGender: "men", avatarIndex: 11, birthYear: 1991, musicEducation: "CONSERVATORY", commitment: "PROFESSIONAL", travelRadius: "INTERNATIONAL" },
    { gender: "FEMALE", avatarGender: "women", avatarIndex: 12, birthYear: 1999, musicEducation: "PRIVATE_LESSONS", commitment: "HOBBY", travelRadius: "REGIONAL" },
    { gender: "FEMALE", avatarGender: "women", avatarIndex: 13, birthYear: 1995, musicEducation: "MUSIC_SCHOOL", commitment: "PART_TIME", travelRadius: "COUNTRY" },
    { gender: "MALE", avatarGender: "men", avatarIndex: 14, birthYear: 1996, musicEducation: "SELF_TAUGHT", commitment: "PART_TIME", travelRadius: "REGIONAL" },
    { gender: "MALE", avatarGender: "men", avatarIndex: 15, birthYear: 1993, musicEducation: "UNIVERSITY", commitment: "PROFESSIONAL", travelRadius: "COUNTRY" },
  ];

  for (let i = 0; i < musicians.length; i++) {
    const m = musicians[i];
    const cityCoords = cities[m.city];
    const extra = extraData[i];

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email: m.email } });
    if (existingUser) {
      // Update avatar + new fields if missing
      if (!existingUser.image && extra) {
        try {
          const avatarUrl = await downloadAvatar(extra.avatarGender, extra.avatarIndex);
          await prisma.user.update({
            where: { id: existingUser.id },
            data: { image: avatarUrl, gender: extra.gender, birthYear: extra.birthYear },
          });
          await prisma.musicianProfile.updateMany({
            where: { userId: existingUser.id },
            data: {
              musicEducation: extra.musicEducation,
              commitment: extra.commitment,
              travelRadius: extra.travelRadius,
              onboardingCompletedAt: new Date(),
            },
          });
          console.log(`  ↻ updated ${m.name} with avatar + extra fields`);
        } catch (err) {
          console.warn(`  ⚠ avatar download failed for ${m.name}:`, err);
        }
      }
      continue;
    }

    // Download avatar
    let avatarUrl: string | null = null;
    if (extra) {
      try {
        avatarUrl = await downloadAvatar(extra.avatarGender, extra.avatarIndex);
        console.log(`  ✓ avatar for ${m.name}`);
      } catch (err) {
        console.warn(`  ⚠ avatar failed for ${m.name}:`, err);
      }
    }

    const user = await prisma.user.create({
      data: {
        email: m.email,
        name: m.name,
        passwordHash: demoHash,
        emailVerified: new Date(),
        image: avatarUrl,
        gender: extra?.gender,
        birthYear: extra?.birthYear,
      },
    });

    const profile = await prisma.musicianProfile.create({
      data: {
        userId: user.id,
        bio: m.bio,
        experienceLevel: m.experienceLevel,
        city: m.city,
        latitude: cityCoords.lat,
        longitude: cityCoords.lng,
        lookingFor: m.lookingFor,
        availableDays: m.availableDays,
        musicEducation: extra?.musicEducation,
        commitment: extra?.commitment,
        travelRadius: extra?.travelRadius,
        onboardingCompletedAt: new Date(),
      },
    });

    for (const inst of m.instruments) {
      await prisma.musicianInstrument.create({
        data: {
          musicianId: profile.id,
          instrumentId: instrumentMap[inst.name],
          skillLevel: inst.skillLevel,
          isPrimary: inst.isPrimary,
        },
      });
    }

    for (const genreSlug of m.genres) {
      await prisma.musicianGenre.create({
        data: {
          musicianId: profile.id,
          genreId: genreMap[genreSlug],
        },
      });
    }

    if (m.verified && supervoice) {
      await prisma.schoolVerification.create({
        data: {
          userId: user.id,
          schoolId: supervoice.id,
          program: "Pop Vocal",
          code: `SV-DEMO-${String(i + 1).padStart(3, "0")}`,
        },
      });
    }
  }

  const demoMusicians = await prisma.user.findMany({
    where: { email: { endsWith: "@bandmatch.test" } },
    orderBy: { email: "asc" },
    take: 15,
  });

  const bandsData = [
    {
      name: "Stakleni Zid",
      bio: "Rock bend iz Beograda osnovan 2019. Sviramo alternativni rok sa elementima posta.",
      city: "Beograd",
      lat: 44.787,
      lng: 20.457,
      foundedYear: 2019,
      hasGigs: true,
      genres: ["rock", "alternativa"],
      needs: [{ inst: "Vokal", urgency: "HIGH" as const }],
      creatorIdx: 0,
      memberIdxs: [1, 2],
      memberInstruments: ["Električna gitara", "Bubnjevi"],
    },
    {
      name: "Crni Oblak",
      bio: "Metal bend iz Niša. Teški rifovi, brzi tempovi.",
      city: "Niš",
      lat: 43.321,
      lng: 21.896,
      foundedYear: 2020,
      hasGigs: true,
      genres: ["metal", "rock"],
      needs: [{ inst: "Bas gitara", urgency: "NORMAL" as const }],
      creatorIdx: 3,
      memberIdxs: [4],
      memberInstruments: ["Električna gitara"],
    },
    {
      name: "Zvučni Talasi",
      bio: "Pop-rock iz Novog Sada sa modernom produkcijom.",
      city: "Novi Sad",
      lat: 45.267,
      lng: 19.833,
      foundedYear: 2021,
      hasGigs: false,
      genres: ["pop", "rock"],
      needs: [
        { inst: "Klavir", urgency: "NORMAL" as const },
        { inst: "Vokal", urgency: "HIGH" as const },
      ],
      creatorIdx: 5,
      memberIdxs: [6, 7],
      memberInstruments: ["Akustična gitara", "Bas gitara"],
    },
    {
      name: "Sumrak Kvintet",
      bio: "Jazz kvintet koji kombinuje tradicionalni jazz sa modernim zvukom.",
      city: "Beograd",
      lat: 44.787,
      lng: 20.457,
      foundedYear: 2018,
      hasGigs: true,
      genres: ["jazz", "funk"],
      needs: [{ inst: "Truba", urgency: "LOW" as const }],
      creatorIdx: 8,
      memberIdxs: [9, 10],
      memberInstruments: ["Saksofon", "Klavir"],
    },
    {
      name: "Digitalni Puls",
      bio: "Elektronski projekat iz Beograda. Live nastupima.",
      city: "Beograd",
      lat: 44.787,
      lng: 20.457,
      foundedYear: 2022,
      hasGigs: true,
      genres: ["elektronska", "alternativa"],
      needs: [{ inst: "Vokal", urgency: "NORMAL" as const }],
      creatorIdx: 11,
      memberIdxs: [12],
      memberInstruments: ["Sintisajzer"],
    },
  ];

  for (const b of bandsData) {
    if (!demoMusicians[b.creatorIdx]) continue;

    const existing = await prisma.band.findFirst({ where: { name: b.name } });
    if (existing) {
      continue;
    }

    const _band = await prisma.band.create({
      data: {
        name: b.name,
        bio: b.bio,
        city: b.city,
        latitude: b.lat,
        longitude: b.lng,
        foundedYear: b.foundedYear,
        hasGigs: b.hasGigs,
        createdById: demoMusicians[b.creatorIdx].id,
        genres: {
          create: b.genres.filter((s) => genreMap[s]).map((s) => ({ genreId: genreMap[s] })),
        },
        instrumentNeeds: {
          create: b.needs
            .filter((n) => instrumentMap[n.inst])
            .map((n) => ({
              instrumentId: instrumentMap[n.inst],
              urgency: n.urgency,
            })),
        },
        members: {
          create: [
            { userId: demoMusicians[b.creatorIdx].id, role: "ADMIN" },
            ...b.memberIdxs
              .filter((i) => demoMusicians[i])
              .map((i, idx) => ({
                userId: demoMusicians[i].id,
                role: "MEMBER" as const,
                instrumentId: b.memberInstruments[idx]
                  ? (instrumentMap[b.memberInstruments[idx]] ?? null)
                  : null,
              })),
          ],
        },
      },
    });
  }

  // ── Events — za testiranje filtera (grad + tip) ────────────────────
  const demoUserIds = demoMusicians.map((u) => u.id);
  await prisma.event.deleteMany({ where: { creatorId: { in: demoUserIds } } });

  const now = new Date();
  const daysFromNow = (d: number, h = 20, m = 0) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() + d);
    dt.setHours(h, m, 0, 0);
    return dt;
  };

  const eventsData = [
    // Beograd — 6 događaja, svi tipovi
    { title: "Nedeljni jam u Kvaki", type: "JAM_SESSION" as const, city: "Beograd", venue: "KC Grad", startsAt: daysFromNow(3, 20), description: "Otvoreni jam — donesi instrument. Dobrodošli svi nivoi.", creatorIdx: 0, rsvpIdxs: [1, 2, 5, 7] },
    { title: "Rokenrol noć: Stakleni Zid + gosti", type: "GIG" as const, city: "Beograd", venue: "Dorćol Platz", startsAt: daysFromNow(10, 21), description: "Double bill — dva beogradska alternativna benda.", creatorIdx: 1, rsvpIdxs: [0, 3, 4, 8, 11] },
    { title: "Audicija za vokalistu", type: "AUDITION" as const, city: "Beograd", venue: "Studio Terazije 9", startsAt: daysFromNow(6, 18), description: "Tražimo vokala/vokalistkinju za alternativni rok bend. Pripremite dve pesme.", creatorIdx: 2, rsvpIdxs: [9, 12] },
    { title: "Radionica produkcije (Ableton)", type: "WORKSHOP" as const, city: "Beograd", venue: "Magacin u Kraljevića Marka", startsAt: daysFromNow(14, 18), description: "Intro u Ableton Live — routing, workflow, tips. Potrebno je poneti laptop.", creatorIdx: 3, rsvpIdxs: [6, 10, 13, 14] },
    { title: "Probe pre turneje", type: "REHEARSAL" as const, city: "Beograd", venue: "Proba Studio Vračar", startsAt: daysFromNow(8, 19), description: "Zatvorena proba — samo pozvani članovi.", creatorIdx: 1, rsvpIdxs: [] },
    { title: "Bluz veče u Hali 4", type: "GIG" as const, city: "Beograd", venue: "Hala 4", startsAt: daysFromNow(21, 22), description: "Povratak bluz veselja. 3 benda, jedna scena.", creatorIdx: 4, rsvpIdxs: [0, 2, 5, 7, 12] },

    // Novi Sad — 4 događaja
    { title: "Open stage @ SKC", type: "JAM_SESSION" as const, city: "Novi Sad", venue: "SKC Fabrika", startsAt: daysFromNow(5, 20, 30), description: "Otvoreni mikrofon — 15 min po izvodjaču. Prijave na licu mesta.", creatorIdx: 5, rsvpIdxs: [6, 8, 11] },
    { title: "Jazz & vino", type: "GIG" as const, city: "Novi Sad", venue: "Klub Trag", startsAt: daysFromNow(12, 20), description: "Akustični jazz duo — vino po specijalnoj ceni.", creatorIdx: 6, rsvpIdxs: [1, 9, 13] },
    { title: "Audicija za bas gitaru", type: "AUDITION" as const, city: "Novi Sad", venue: "Kod Bade", startsAt: daysFromNow(18, 19), description: "Funk/pop projekat traži basistu. Potreban je dobar timing i osećaj za groove.", creatorIdx: 7, rsvpIdxs: [2, 4] },
    { title: "Radionica: pevanje kao band", type: "WORKSHOP" as const, city: "Novi Sad", venue: "Music House NS", startsAt: daysFromNow(25, 11), description: "Harmonije, dinamika, mikrofonska tehnika za grupno pevanje.", creatorIdx: 8, rsvpIdxs: [3, 10, 14] },

    // Niš — 3 događaja
    { title: "Nišvil posebno izdanje", type: "GIG" as const, city: "Niš", venue: "Tvrđava, letnja scena", startsAt: daysFromNow(30, 21), description: "Pre-festival loša svirka sa 4 domaća benda. Pijte pivo.", creatorIdx: 9, rsvpIdxs: [0, 5, 7, 13] },
    { title: "Metalci na okupu", type: "JAM_SESSION" as const, city: "Niš", venue: "Apash Rock Bar", startsAt: daysFromNow(16, 21), description: "Metal/hard rock jam. Bring your axe, amps provided.", creatorIdx: 10, rsvpIdxs: [2, 11] },
    { title: "Radionica: ritam sekcija", type: "WORKSHOP" as const, city: "Niš", venue: "Akademija Umetnosti", startsAt: daysFromNow(40, 17), description: "Bas + bubanj — kako graditi čvrstu osnovu. Za srednji nivo.", creatorIdx: 11, rsvpIdxs: [1, 4, 8, 12] },

    // Kragujevac — 2 događaja
    { title: "Akustični nastup u Libero Art", type: "GIG" as const, city: "Kragujevac", venue: "Libero Art", startsAt: daysFromNow(20, 20), description: "Akustično veče sa lokalnim kantautorima.", creatorIdx: 12, rsvpIdxs: [5, 9] },
    { title: "Probe za nastup", type: "REHEARSAL" as const, city: "Kragujevac", venue: "Music Factory KG", startsAt: daysFromNow(15, 18), description: "Poslednje probe pre nastupa u Beogradu.", creatorIdx: 13, rsvpIdxs: [] },

    // Subotica — 2 događaja
    { title: "Jam session u Lifki", type: "JAM_SESSION" as const, city: "Subotica", venue: "Restoran Lifka", startsAt: daysFromNow(9, 21), description: "Prijateljski jam — svi žanrovi dobrodošli.", creatorIdx: 14, rsvpIdxs: [3, 6] },
    { title: "Audicija za klavijature", type: "AUDITION" as const, city: "Subotica", venue: "Klub Elektronika", startsAt: daysFromNow(28, 19), description: "Pop-rock projekat traži klavijaturistu. Obavezno znanje analognih sintisajzera.", creatorIdx: 0, rsvpIdxs: [8] },

    // Čačak — 1 događaj
    { title: "Proba + druženje", type: "REHEARSAL" as const, city: "Čačak", venue: "DOM Kulture", startsAt: daysFromNow(22, 19), description: "Otvorena proba kluba — posle druženja.", creatorIdx: 2, rsvpIdxs: [10, 14], cancelled: true },
  ];

  for (const e of eventsData) {
    const creator = demoMusicians[e.creatorIdx];
    if (!creator) continue;
    const cancelled = "cancelled" in e && e.cancelled === true;
    await prisma.event.create({
      data: {
        title: e.title,
        description: e.description,
        type: e.type,
        city: e.city,
        venue: e.venue,
        startsAt: e.startsAt,
        creatorId: creator.id,
        // Jedan otkazan događaj — pokriva RSVP-blokadu (R-1) i čini stanje realnim.
        ...(cancelled
          ? {
              cancelledAt: new Date(),
              cancelledById: creator.id,
              cancelledReason: "Termin otkazan zbog drugih obaveza.",
            }
          : {}),
        rsvps: {
          create: e.rsvpIdxs
            .filter((i) => demoMusicians[i] && demoMusicians[i].id !== creator.id)
            .map((i) => ({ userId: demoMusicians[i].id, status: "GOING" as const })),
        },
      },
    });
  }
  console.log(`📅 seeded ${eventsData.length} events across multiple cities`);

  // === CONVERSATIONS ===
  // One seeded thread (Milica ↔ Nikola) so the messaging flow has data on a fresh DB.
  await prisma.conversation.deleteMany({});
  const milica = demoMusicians.find((u) => u.email === "demo1@bandmatch.test");
  const nikola = demoMusicians.find((u) => u.email === "demo2@bandmatch.test");
  if (milica && nikola) {
    const base = Date.now();
    const at = (offsetMs: number) => new Date(base + offsetMs);
    await prisma.conversation.create({
      data: {
        lastMessageAt: at(2000),
        participants: {
          create: [
            { userId: milica.id, lastReadAt: at(2000) },
            { userId: nikola.id }, // Nikola hasn't read the last message
          ],
        },
        messages: {
          create: [
            { senderId: milica.id, content: "Zdravo Nikola! Video sam tvoj profil — tražim bubnjara za projekat.", createdAt: at(0) },
            { senderId: nikola.id, content: "Ćao Milice! Zvuči zanimljivo — koji žanr sviraš?", createdAt: at(1000) },
            { senderId: milica.id, content: "Indie rock, probe u Beogradu. Možemo da se čujemo?", createdAt: at(2000) },
          ],
        },
      },
    });
    console.log("💬 seeded 1 conversation (Milica ↔ Nikola)");
  }

  // === REPORTS ===
  await prisma.report.deleteMany({});

  const reporter1 = demoMusicians[0]; // demo1
  const reported1 = demoMusicians[2]; // demo3 (po sortu email-a)
  const reported2 = demoMusicians[3]; // demo4

  if (!reporter1 || !reported1 || !reported2) {
    console.log("⏭️  preskačem report seed — nema dovoljno demo usera");
  } else {
    const sampleMedia = await prisma.media.findFirst({
      where: { userId: reported1.id, type: "IMAGE" },
    });
    const sampleReview = await prisma.review.findFirst({
      where: { reviewedId: reported2.id },
    });
    const sampleEvent = await prisma.event.findFirst({
      where: { creatorId: reported2.id },
    });

    const reportsData: any[] = [
      {
        reporterId: reporter1.id,
        reportedId: reported1.id,
        targetType: "USER",
        targetId: reported1.id,
        reason: "SPAM",
        details: "Šalje mi DMs već 3 dana, blokirala sam ga ali javi se sa novih naloga.",
        status: "PENDING",
      },
      {
        reporterId: reporter1.id,
        reportedId: reported2.id,
        targetType: "USER",
        targetId: reported2.id,
        reason: "FAKE_PROFILE",
        details: "Pretvara se da svira više instrumenata; rekao mi je drugu priču na sastanku.",
        status: "PENDING",
      },
    ];

    if (sampleMedia) {
      reportsData.push({
        reporterId: reporter1.id,
        reportedId: reported1.id,
        targetType: "MEDIA",
        targetId: sampleMedia.id,
        reason: "INAPPROPRIATE_CONTENT",
        details: "Slika ima neumesan tekst u pozadini.",
        status: "PENDING",
      });
    }

    if (sampleReview) {
      reportsData.push({
        reporterId: reporter1.id,
        reportedId: reported2.id,
        targetType: "REVIEW",
        targetId: sampleReview.id,
        reason: "OTHER",
        details: "Lažna recenzija — nikada nismo zajedno svirali.",
        status: "PENDING",
      });
    }

    if (sampleEvent) {
      reportsData.push({
        reporterId: reporter1.id,
        reportedId: reported2.id,
        targetType: "EVENT",
        targetId: sampleEvent.id,
        reason: "SPAM",
        details: "Promotivni event bez stvarne svirke.",
        status: "PENDING",
      });
    }

    for (const data of reportsData) {
      await prisma.report.create({ data });
    }
    console.log(`🚩 seeded ${reportsData.length} demo prijava`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch((_e) => {
    prisma.$disconnect();
    process.exit(1);
  });
