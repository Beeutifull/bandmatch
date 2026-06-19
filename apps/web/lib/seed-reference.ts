import type { PrismaClient } from "@prisma/client";

/**
 * Referentni (lookup) podaci koji moraju da postoje da bi onboarding/pretraga radili:
 * žanrovi, instrumenti, školski partneri. Idempotentno (upsert) — bezbedno za
 * pokretanje na svakom startu aplikacije i u seed-u. NE sadrži demo korisnike.
 */

export const GENRES = [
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

export const INSTRUMENTS = [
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

export const SCHOOL_PARTNERS = [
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

export async function ensureReferenceData(prisma: PrismaClient): Promise<void> {
  for (const genre of GENRES) {
    await prisma.genre.upsert({ where: { slug: genre.slug }, update: {}, create: genre });
  }
  for (const instrument of INSTRUMENTS) {
    await prisma.instrument.upsert({
      where: { name: instrument.name },
      update: { icon: instrument.icon, category: instrument.category },
      create: instrument,
    });
  }
  for (const school of SCHOOL_PARTNERS) {
    await prisma.schoolPartner.upsert({
      where: { slug: school.slug },
      update: {},
      create: school,
    });
  }
}
