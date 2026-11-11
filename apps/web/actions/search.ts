"use server";

import type { Prisma } from "@prisma/client";
import type { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getMusicianMatchesBatch } from "@/lib/matching";
import { boundingBox, GEO_SEARCH_MAX_ROWS, haversine } from "@/lib/utils/geo";
import { searchSchema } from "@/lib/validators";

type SearchInput = z.input<typeof searchSchema>;

/** Koliko kandidata se ocenjuje za sortiranje po podudaranju. */
const RELEVANCE_POOL_SIZE = 300;

// Rezultati pretrage idu u client komponentu (SearchTabs), pa sve što vratimo
// završi u browseru. Kontakti imaju svoje *Public flagove i prikazuju se samo
// na profilu; koordinate otkrivaju gde neko živi. Kartica ništa od toga ne koristi.
const PRIVATE_PROFILE_FIELDS = {
  phone: true,
  websiteUrl: true,
  instagramHandle: true,
  youtubeUrl: true,
  tiktokHandle: true,
  latitude: true,
  longitude: true,
} as const satisfies Prisma.MusicianProfileOmit;

export async function searchMusicians(input: SearchInput) {
  const {
    query,
    genreIds,
    instrumentIds,
    city,
    experienceLevel,
    maxDistance,
    latitude,
    longitude,
    page,
    perPage,
    sortBy,
  } = searchSchema.parse(input);

  // Build the where clause dynamically
  const session = await auth();
  const where: Prisma.MusicianProfileWhereInput = {
    user: { bannedAt: null },
  };

  // Exclude the viewer's own profile from results.
  if (session?.user?.id) {
    where.userId = { not: session.user.id };
  }

  if (genreIds?.length) {
    where.genres = { some: { genreId: { in: genreIds } } };
  }

  if (instrumentIds?.length) {
    where.instruments = { some: { instrumentId: { in: instrumentIds } } };
  }

  if (city) {
    where.city = { contains: city, mode: "insensitive" };
  }

  if (experienceLevel) {
    where.experienceLevel = experienceLevel;
  }

  if (query) {
    where.OR = [
      { bio: { contains: query, mode: "insensitive" } },
      { user: { name: { contains: query, mode: "insensitive" } } },
      {
        instruments: {
          some: {
            instrument: {
              name: { contains: query, mode: "insensitive" },
            },
          },
        },
      },
    ];
  }

  // Determine ordering
  let orderBy: Prisma.MusicianProfileOrderByWithRelationInput;
  switch (sortBy) {
    case "newest":
      orderBy = { user: { createdAt: "desc" } };
      break;
    default:
      orderBy = { user: { lastActiveAt: "desc" } };
      break;
  }

  const needsGeoFilter = maxDistance && latitude != null && longitude != null;

  // If geo filtering, fetch all matching records and filter in JS
  if (needsGeoFilter) {
    // Predfilter u SQL-u (pravougaonik oko tačke) i plafon redova: ranije se
    // učitavala cela tabela profila, a akciju može da pozove svaki klijent.
    const allResults = await db.musicianProfile.findMany({
      where: { ...where, ...boundingBox(latitude, longitude, maxDistance) },
      orderBy,
      take: GEO_SEARCH_MAX_ROWS,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            createdAt: true,
            schoolVerification: { select: { school: { select: { name: true } } } },
          },
        },
        instruments: { include: { instrument: true } },
        genres: { include: { genre: true } },
      },
    });

    // Filter by distance
    const filtered = allResults.filter((profile) => {
      if (profile.latitude == null || profile.longitude == null) return false;
      const dist = haversine(latitude!, longitude!, profile.latitude, profile.longitude);
      return dist <= maxDistance!;
    });

    // Attach distance and sort by it if requested
    const withDistance = filtered.map((profile) => {
      const {
        phone: _phone,
        websiteUrl: _websiteUrl,
        instagramHandle: _instagramHandle,
        youtubeUrl: _youtubeUrl,
        tiktokHandle: _tiktokHandle,
        latitude: lat,
        longitude: lng,
        ...publicProfile
      } = profile;
      return {
        ...publicProfile,
        // Zaokruženo na ceo km: dovoljno za sortiranje, ne otkriva tačnu lokaciju.
        distance: Math.round(haversine(latitude!, longitude!, lat!, lng!)),
      };
    });

    if (sortBy === "distance") {
      withDistance.sort((a, b) => a.distance - b.distance);
    }

    const total = withDistance.length;
    const totalPages = Math.ceil(total / perPage);
    const results = withDistance.slice((page - 1) * perPage, page * perPage);

    return { results, total, page, totalPages };
  }

  // "Relevantnost" za prijavljenog muzičara znači najbolje podudaranje prvo.
  // Ranije je to bio redosled po poslednjoj aktivnosti, pa su muzičari iz
  // drugih gradova sa 30% podudaranja stajali ispred onih sa 60%.
  if (sortBy === "relevance" && session?.user?.id) {
    const pool = await db.musicianProfile.findMany({
      where,
      orderBy,
      take: RELEVANCE_POOL_SIZE,
      select: { userId: true },
    });
    const scores = await getMusicianMatchesBatch(
      session.user.id,
      pool.map((p) => p.userId),
    );
    if (scores.size > 0) {
      // Stabilno sortiranje: isti skor zadržava redosled po aktivnosti.
      const ranked = pool
        .map((p) => p.userId)
        .sort((a, b) => (scores.get(b)?.score ?? 0) - (scores.get(a)?.score ?? 0));
      const pageIds = ranked.slice((page - 1) * perPage, page * perPage);
      const rows = await db.musicianProfile.findMany({
        where: { userId: { in: pageIds } },
        omit: PRIVATE_PROFILE_FIELDS,
        include: {
          user: {
          select: {
            id: true,
            name: true,
            image: true,
            createdAt: true,
            schoolVerification: { select: { school: { select: { name: true } } } },
          },
        },
          instruments: { include: { instrument: true } },
          genres: { include: { genre: true } },
        },
      });
      const byUser = new Map(rows.map((r) => [r.userId, r]));
      const results = pageIds.flatMap((id) => byUser.get(id) ?? []);
      return {
        results,
        total: ranked.length,
        page,
        totalPages: Math.ceil(ranked.length / perPage),
      };
    }
  }

  // Standard query with pagination
  const [results, total] = await Promise.all([
    db.musicianProfile.findMany({
      where,
      orderBy,
      skip: (page - 1) * perPage,
      take: perPage,
      omit: PRIVATE_PROFILE_FIELDS,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            createdAt: true,
            schoolVerification: { select: { school: { select: { name: true } } } },
          },
        },
        instruments: { include: { instrument: true } },
        genres: { include: { genre: true } },
      },
    }),
    db.musicianProfile.count({ where }),
  ]);

  const totalPages = Math.ceil(total / perPage);
  return { results, total, page, totalPages };
}

export async function searchBands(input: unknown) {
  const params = searchSchema.parse(input);
  const { query, genreIds, instrumentIds, city, maxDistance, latitude, longitude, page, perPage } =
    params;

  const where: Prisma.BandWhereInput = {
    members: { some: { role: "ADMIN", user: { bannedAt: null } } },
  };

  if (genreIds?.length) {
    where.genres = { some: { genreId: { in: genreIds } } };
  }

  if (instrumentIds?.length) {
    where.instrumentNeeds = { some: { instrumentId: { in: instrumentIds } } };
  }

  if (city) {
    where.city = { contains: city, mode: "insensitive" };
  }

  if (query) {
    where.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { bio: { contains: query, mode: "insensitive" } },
    ];
  }

  if (latitude && longitude && maxDistance) {
    // Fetch all, filter by distance, then paginate
    const allResults = await db.band.findMany({
      where: { ...where, ...boundingBox(latitude, longitude, maxDistance) },
      take: GEO_SEARCH_MAX_ROWS,
      include: {
        genres: { include: { genre: true } },
        instrumentNeeds: { include: { instrument: true } },
        members: {
          include: { user: { select: { id: true, name: true, image: true } } },
        },
        _count: { select: { members: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const filtered = allResults.filter((r) => {
      if (!r.latitude || !r.longitude) return false;
      return haversine(latitude, longitude, r.latitude, r.longitude) <= maxDistance;
    });

    const total = filtered.length;
    const paged = filtered.slice((page - 1) * perPage, page * perPage);
    return { results: paged, total, page, totalPages: Math.ceil(total / perPage) };
  }

  // Normal path without geo — use DB pagination
  const [results, total] = await Promise.all([
    db.band.findMany({
      where,
      include: {
        genres: { include: { genre: true } },
        instrumentNeeds: { include: { instrument: true } },
        members: {
          include: { user: { select: { id: true, name: true, image: true } } },
        },
        _count: { select: { members: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.band.count({ where }),
  ]);

  return { results, total, page, totalPages: Math.ceil(total / perPage) };
}

export type MusicianSearchResult = Awaited<ReturnType<typeof searchMusicians>>;
export type BandSearchResult = Awaited<ReturnType<typeof searchBands>>;
