"use server";

import { unlink } from "node:fs/promises";
import path from "node:path";
import { revalidatePath, unstable_cache } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { musicianProfileSchema } from "@/lib/validators";

/**
 * Avatar URL koji upload ruta vraća: /api/uploads/avatars/<uuid>.<ext>.
 * Sve ostalo (tuđi video, slike iz galerije, thumbnail-i) se odbija, inače
 * bi korisnik mogao da "pozajmi" tuđi fajl kao avatar i da ga zatim obriše
 * sledećom promenom avatara.
 */
const AVATAR_URL_RE =
  /^\/api\/uploads\/avatars\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpe?g|png|webp|gif)$/i;

/** Best-effort brisanje fajla sa diska po /api/uploads/... URL-u (ne ruši akciju). */
async function deleteUploadByUrl(url: string | null | undefined) {
  if (!url?.startsWith("/api/uploads/")) return;
  const rel = url.replace("/api/uploads/", "");
  const abs = path.join(process.cwd(), "uploads", rel);
  if (!abs.startsWith(path.join(process.cwd(), "uploads") + path.sep)) return;
  try {
    await unlink(abs);
  } catch {
    // fajl možda ne postoji — ignoriši
  }
}

export async function upsertMusicianProfile(data: unknown) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const result = musicianProfileSchema.safeParse(data);
  if (!result.success) {
    return { error: result.error.issues.map((i) => i.message).join(", ") };
  }
  const parsed = result.data;
  const { instrumentIds, genreIds, name, birthYear, gender, ...profileData } = parsed;

  try {
    await db.$transaction(async (tx) => {
      // Update user (name, birthYear, gender are on User, not MusicianProfile)
      await tx.user.update({
        where: { id: session.user!.id },
        data: {
          name,
          birthYear: birthYear ?? null,
          gender: gender ?? null,
        },
      });

      await tx.musicianProfile.upsert({
        where: { userId: session.user!.id },
        create: {
          userId: session.user!.id,
          ...profileData,
          instruments: {
            create: instrumentIds.map((i) => ({
              instrumentId: i.instrumentId,
              skillLevel: i.skillLevel,
              isPrimary: i.isPrimary,
            })),
          },
          genres: {
            create: genreIds.map((id) => ({ genreId: id })),
          },
        },
        update: {
          ...profileData,
          instruments: {
            deleteMany: {},
            create: instrumentIds.map((i) => ({
              instrumentId: i.instrumentId,
              skillLevel: i.skillLevel,
              isPrimary: i.isPrimary,
            })),
          },
          genres: {
            deleteMany: {},
            create: genreIds.map((id) => ({ genreId: id })),
          },
        },
      });
    });

    revalidatePath("/profil");
    revalidatePath("/dashboard");
    return { success: true, profileId: session.user.id };
  } catch (error) {
    console.error("Prisma upsert error:", error);
    // Detalji greške ostaju u server logu; klijent ne treba da vidi Prisma internals.
    return { error: "Greška pri čuvanju profila. Pokušaj ponovo." };
  }
}

export async function updateAvatar(imageUrl: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  if (!AVATAR_URL_RE.test(imageUrl)) {
    throw new Error("Nevažeća URL adresa slike");
  }
  const [prev, takenByOther] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      select: { image: true },
    }),
    db.user.count({ where: { image: imageUrl, id: { not: session.user.id } } }),
  ]);
  if (takenByOther > 0) {
    throw new Error("Nevažeća URL adresa slike");
  }
  await db.user.update({
    where: { id: session.user.id },
    data: { image: imageUrl },
  });
  // Obriši stari avatar fajl sa diska (sprečava gomilanje siročadi).
  // Briše se samo fajl iz avatars foldera koji niko drugi ne koristi
  // (štiti i od avatara postavljenih pre uvođenja AVATAR_URL_RE provere).
  if (prev?.image && prev.image !== imageUrl && AVATAR_URL_RE.test(prev.image)) {
    const sharedWithOther = await db.user.count({
      where: { image: prev.image, id: { not: session.user.id } },
    });
    if (sharedWithOther === 0) await deleteUploadByUrl(prev.image);
  }
  revalidatePath("/profil");
}

const GENRES_CACHE_TTL_SECONDS = 5 * 60;
const INSTRUMENTS_CACHE_TTL_SECONDS = 5 * 60;

const cachedGenres = unstable_cache(
  async () => db.genre.findMany({ orderBy: { name: "asc" } }),
  ["genres:all"],
  { revalidate: GENRES_CACHE_TTL_SECONDS, tags: ["genres"] },
);

const cachedInstruments = unstable_cache(
  async () => db.instrument.findMany({ orderBy: { category: "asc" } }),
  ["instruments:all"],
  { revalidate: INSTRUMENTS_CACHE_TTL_SECONDS, tags: ["instruments"] },
);

export async function getGenres() {
  return cachedGenres();
}

export async function getInstruments() {
  return cachedInstruments();
}

export async function getMyProfile() {
  const session = await auth();
  if (!session?.user) return null;

  // select, ne include: i sopstveni passwordHash i tokeni ne treba da napuste server.
  return db.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      image: true,
      birthYear: true,
      gender: true,
      musicianProfile: {
        include: { instruments: true, genres: true },
      },
    },
  });
}

export async function getPublicProfile(userId: string) {
  // Posmatrač se uzima iz sesije, ne od pozivaoca: ovo je javna server akcija,
  // pa bi prosleđen viewerId = userId otkrio sakrivene medije i recenzije.
  const session = await auth();
  const isOwner = session?.user?.id === userId;
  const user = await db.user.findUnique({
    where: { id: userId },
    // select umesto include: ova funkcija je javna server akcija, pa ne sme da
    // vrati passwordHash, email, tokene i ostala interna polja.
    select: {
      id: true,
      name: true,
      image: true,
      birthYear: true,
      gender: true,
      bannedAt: true,
      musicianProfile: {
        include: {
          instruments: { include: { instrument: true } },
          genres: { include: { genre: true } },
        },
      },
      media: {
        // Ostali vide samo obrađene i nesakrivene medije. PROCESSING red još
        // pokazuje na sirov izvorni fajl sa svim metapodacima (npr. GPS).
        where: isOwner ? {} : { hiddenAt: null, status: "READY" },
        orderBy: { sortOrder: "asc" },
      },
      reviewsReceived: {
        where: isOwner ? {} : { hiddenAt: null },
        include: { reviewer: { select: { id: true, name: true, image: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
      schoolVerification: {
        include: { school: { select: { id: true, name: true, slug: true } } },
      },
    },
  });

  if (!user || user.bannedAt !== null) return null;

  const { bannedAt: _bannedAt, ...publicUser } = user;
  const p = publicUser.musicianProfile;
  if (!p || isOwner) return publicUser;

  // Privatne kontakte i tačnu lokaciju vidi samo vlasnik.
  return {
    ...publicUser,
    musicianProfile: {
      ...p,
      phone: p.phonePublic ? p.phone : null,
      instagramHandle: p.instagramPublic ? p.instagramHandle : null,
      youtubeUrl: p.youtubePublic ? p.youtubeUrl : null,
      websiteUrl: p.websitePublic ? p.websiteUrl : null,
      tiktokHandle: p.tiktokPublic ? p.tiktokHandle : null,
      latitude: null,
      longitude: null,
    },
  };
}
