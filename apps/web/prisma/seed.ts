import dotenv from "dotenv";
import path from "path";

// Load .env from the web app root (where this script runs from)
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../.env.local"), override: true });

import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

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

  // ========== DEMO PROFILES ==========

  console.log("Seeding demo profiles...");

  const allGenres = await prisma.genre.findMany();
  const allInstruments = await prisma.instrument.findMany();
  const genreMap = Object.fromEntries(allGenres.map((g) => [g.slug, g.id]));
  const instrumentMap = Object.fromEntries(allInstruments.map((i) => [i.name, i.id]));

  const supervoice = await prisma.schoolPartner.findUnique({ where: { slug: "supervoice" } });
  const demoHash = await bcrypt.hash("Demo123!", 12);

  // City coordinates
  const cities = {
    Beograd:    { lat: 44.787, lng: 20.457 },
    "Novi Sad": { lat: 45.267, lng: 19.833 },
    Niš:        { lat: 43.321, lng: 21.896 },
    Kragujevac: { lat: 44.012, lng: 20.926 },
    Subotica:   { lat: 46.100, lng: 19.667 },
  } as const;

  type CityName = keyof typeof cities;

  // ---------- 15 Musicians ----------

  const musicians: Array<{
    email: string;
    name: string;
    city: CityName;
    bio: string;
    experienceLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";
    lookingFor: Array<"BAND" | "JAM_SESSION" | "STUDIO_RECORDING" | "TEACHING" | "GIG" | "COLLABORATION">;
    availableDays: number[];
    instruments: Array<{ name: string; skillLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL"; isPrimary: boolean }>;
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
      instruments: [{ name: "Vokal", skillLevel: "PROFESSIONAL", isPrimary: true }, { name: "Klavir", skillLevel: "INTERMEDIATE", isPrimary: false }],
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
      instruments: [{ name: "Električna gitara", skillLevel: "PROFESSIONAL", isPrimary: true }, { name: "Akustična gitara", skillLevel: "ADVANCED", isPrimary: false }],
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
      instruments: [{ name: "Bubnjevi", skillLevel: "PROFESSIONAL", isPrimary: true }, { name: "Perkusije", skillLevel: "ADVANCED", isPrimary: false }],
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
      instruments: [{ name: "Klavir", skillLevel: "ADVANCED", isPrimary: true }, { name: "Sintisajzer", skillLevel: "INTERMEDIATE", isPrimary: false }],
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
      instruments: [{ name: "Orgulje", skillLevel: "INTERMEDIATE", isPrimary: true }, { name: "Klavir", skillLevel: "INTERMEDIATE", isPrimary: false }],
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

  for (let i = 0; i < musicians.length; i++) {
    const m = musicians[i];
    const cityCoords = cities[m.city];

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email: m.email } });
    if (existingUser) {
      console.log(`  Skipping musician ${m.name} (already exists)`);
      continue;
    }

    const user = await prisma.user.create({
      data: {
        email: m.email,
        name: m.name,
        type: "MUSICIAN",
        passwordHash: demoHash,
        emailVerified: new Date(),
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

    console.log(`  Created musician: ${m.name}`);
  }

  // ---------- 10 Bands ----------

  const bands: Array<{
    email: string;
    name: string;
    city: CityName;
    bio: string;
    foundedYear: number;
    membersCount: number;
    hasGigs: boolean;
    rehearsalFreq: string;
    genres: string[];
    instrumentNeeds: Array<{ name: string; description: string; urgency: "LOW" | "NORMAL" | "HIGH" }>;
  }> = [
    // 3 rock bands
    {
      email: "demo16@bandmatch.test",
      name: "Stakleni Zid",
      city: "Beograd",
      bio: "Alternativni rock bend iz Beograda, sviramo autorsku muziku od 2019. Imamo EP sa 5 pesama i redovne nastupe u klubu Feedback.",
      foundedYear: 2019,
      membersCount: 4,
      hasGigs: true,
      rehearsalFreq: "2x nedeljno",
      genres: ["rock", "alternativa"],
      instrumentNeeds: [
        { name: "Bas gitara", description: "Tražimo basistu za stalne probe i nastupe", urgency: "HIGH" },
      ],
    },
    {
      email: "demo17@bandmatch.test",
      name: "Crni Oblak",
      city: "Niš",
      bio: "Hard rock bend koji svira kako originale tako i obrade Led Zeppelin i Deep Purple. Osnovan u garaži, sada nastupamo po Srbiji.",
      foundedYear: 2017,
      membersCount: 3,
      hasGigs: true,
      rehearsalFreq: "3x nedeljno",
      genres: ["rock", "blues"],
      instrumentNeeds: [
        { name: "Vokal", description: "Potreban nam je moćan rock vokal", urgency: "HIGH" },
        { name: "Klavir", description: "Klavijaturista za studijski rad", urgency: "LOW" },
      ],
    },
    {
      email: "demo18@bandmatch.test",
      name: "Zvučni Talasi",
      city: "Novi Sad",
      bio: "Indie rock projekat osnovan na EXIT-u 2022. Mešamo post-punk i shoegaze zvuk. Snimili smo prvi singl i spremamo album.",
      foundedYear: 2022,
      membersCount: 3,
      hasGigs: false,
      rehearsalFreq: "1x nedeljno",
      genres: ["indie", "alternativa", "rock"],
      instrumentNeeds: [
        { name: "Bubnjevi", description: "Tražimo bubnjara za kompletiranje postave", urgency: "HIGH" },
      ],
    },
    // 2 pop bands
    {
      email: "demo19@bandmatch.test",
      name: "Neon Kiša",
      city: "Beograd",
      bio: "Synth-pop bend sa retro estetikom. Kombinujemo analogne sintisajzere i moderne produkcijske tehnike. Nastupamo na festivalima.",
      foundedYear: 2020,
      membersCount: 4,
      hasGigs: true,
      rehearsalFreq: "2x nedeljno",
      genres: ["pop", "elektronska"],
      instrumentNeeds: [
        { name: "Prateći vokal", description: "Tražimo prateći vokal za nastupe", urgency: "NORMAL" },
      ],
    },
    {
      email: "demo20@bandmatch.test",
      name: "Kristalna Nit",
      city: "Kragujevac",
      bio: "Pop sastav koji kombinuje tradicionalne srpske melodije sa modernim aranžmanima. Imamo tri singla na streaming platformama.",
      foundedYear: 2021,
      membersCount: 5,
      hasGigs: true,
      rehearsalFreq: "2x nedeljno",
      genres: ["pop", "folk"],
      instrumentNeeds: [
        { name: "Violina", description: "Violinista za studijske snimke i povremene nastupe", urgency: "NORMAL" },
      ],
    },
    // 1 metal band
    {
      email: "demo21@bandmatch.test",
      name: "Čelična Šuma",
      city: "Subotica",
      bio: "Thrash metal bend sa brutalno iskrenim tekstovima na srpskom. Sviramo po celoj Vojvodini i spremamo prvi album.",
      foundedYear: 2018,
      membersCount: 4,
      hasGigs: true,
      rehearsalFreq: "3x nedeljno",
      genres: ["metal", "rock"],
      instrumentNeeds: [
        { name: "Bas gitara", description: "Hitno tražimo basistu, prethodni je otišao", urgency: "HIGH" },
      ],
    },
    // 1 jazz band
    {
      email: "demo22@bandmatch.test",
      name: "Sumrak Kvintet",
      city: "Beograd",
      bio: "Jazz kvintet koji istražuje granice između bebopa i savremenog jazza. Nastupamo u Bitef teatru i na Jazz festivalu u Nišvillu.",
      foundedYear: 2016,
      membersCount: 4,
      hasGigs: true,
      rehearsalFreq: "1x nedeljno",
      genres: ["jazz", "blues"],
      instrumentNeeds: [
        { name: "Kontrabas", description: "Potreban kontrabasista za jazz standard repertoar", urgency: "NORMAL" },
        { name: "Truba", description: "Trubač za proširenje sekcije duvača", urgency: "LOW" },
      ],
    },
    // 1 funk band
    {
      email: "demo23@bandmatch.test",
      name: "Groovoteka",
      city: "Novi Sad",
      bio: "Funk i soul bend sa 7 članova. Sviramo autorske pesme i obrade James Brown-a i Stevie Wonder-a. Plesna muzika za svaku priliku.",
      foundedYear: 2019,
      membersCount: 7,
      hasGigs: true,
      rehearsalFreq: "2x nedeljno",
      genres: ["funk", "soul", "rnb"],
      instrumentNeeds: [
        { name: "Trombon", description: "Trombonista za brass sekciju", urgency: "NORMAL" },
        { name: "Saksofon", description: "Saksofonista za brass sekciju", urgency: "NORMAL" },
      ],
    },
    // 1 folk band
    {
      email: "demo24@bandmatch.test",
      name: "Ognjište",
      city: "Kragujevac",
      bio: "Etno-folk sastav koji čuva tradiciju šumadijskog kraja. Koristimo tradicionalne instrumente u modernim aranžmanima.",
      foundedYear: 2015,
      membersCount: 5,
      hasGigs: true,
      rehearsalFreq: "1x nedeljno",
      genres: ["folk", "etno"],
      instrumentNeeds: [
        { name: "Harmonika", description: "Harmonikašu za tradicionalni repertoar", urgency: "HIGH" },
        { name: "Flauta", description: "Flautista za etno fuzije", urgency: "LOW" },
      ],
    },
    // 1 electronic project
    {
      email: "demo25@bandmatch.test",
      name: "Digitalni Puls",
      city: "Beograd",
      bio: "Elektronski projekat koji spaja techno i ambient sa živim instrumentima. Nastupamo sa vizuelnim projekcijama na alternativnim događajima.",
      foundedYear: 2023,
      membersCount: 2,
      hasGigs: false,
      rehearsalFreq: "1x nedeljno",
      genres: ["elektronska", "alternativa"],
      instrumentNeeds: [
        { name: "Vokal", description: "Vokal za live nastupe i snimanja", urgency: "NORMAL" },
        { name: "Električna gitara", description: "Gitarista za ambient teksture", urgency: "LOW" },
      ],
    },
  ];

  for (const b of bands) {
    const cityCoords = cities[b.city];

    const existingUser = await prisma.user.findUnique({ where: { email: b.email } });
    if (existingUser) {
      console.log(`  Skipping band ${b.name} (already exists)`);
      continue;
    }

    const user = await prisma.user.create({
      data: {
        email: b.email,
        name: b.name,
        type: "BAND",
        passwordHash: demoHash,
        emailVerified: new Date(),
      },
    });

    const profile = await prisma.bandProfile.create({
      data: {
        userId: user.id,
        name: b.name,
        bio: b.bio,
        city: b.city,
        latitude: cityCoords.lat,
        longitude: cityCoords.lng,
        foundedYear: b.foundedYear,
        membersCount: b.membersCount,
        hasGigs: b.hasGigs,
        rehearsalFreq: b.rehearsalFreq,
      },
    });

    for (const genreSlug of b.genres) {
      await prisma.bandGenre.create({
        data: {
          bandId: profile.id,
          genreId: genreMap[genreSlug],
        },
      });
    }

    for (const need of b.instrumentNeeds) {
      await prisma.bandInstrumentNeed.create({
        data: {
          bandId: profile.id,
          instrumentId: instrumentMap[need.name],
          description: need.description,
          urgency: need.urgency,
        },
      });
    }

    console.log(`  Created band: ${b.name}`);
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
