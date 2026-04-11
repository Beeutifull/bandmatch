"use server";

import { db } from "@/lib/db";
import { searchSchema } from "@/lib/validators";
import type { z } from "zod";

type SearchInput = z.input<typeof searchSchema>;

/**
 * Haversine formula — returns distance in km between two lat/lon points.
 */
function haversine(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};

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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let orderBy: any;
  switch (sortBy) {
    case "newest":
      orderBy = { user: { createdAt: "desc" } };
      break;
    case "relevance":
    case "distance":
    default:
      orderBy = { user: { lastActiveAt: "desc" } };
      break;
  }

  const needsGeoFilter =
    maxDistance && latitude != null && longitude != null;

  // If geo filtering, fetch all matching records and filter in JS
  if (needsGeoFilter) {
    const allResults = await db.musicianProfile.findMany({
      where,
      orderBy,
      include: {
        user: { select: { id: true, name: true, image: true, createdAt: true } },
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
    const withDistance = filtered.map((profile) => ({
      ...profile,
      distance: haversine(latitude!, longitude!, profile.latitude!, profile.longitude!),
    }));

    if (sortBy === "distance") {
      withDistance.sort((a, b) => a.distance - b.distance);
    }

    const total = withDistance.length;
    const totalPages = Math.ceil(total / perPage);
    const results = withDistance.slice((page - 1) * perPage, page * perPage);

    return { results, total, page, totalPages };
  }

  // Standard query with pagination
  const [results, total] = await Promise.all([
    db.musicianProfile.findMany({
      where,
      orderBy,
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        user: { select: { id: true, name: true, image: true, createdAt: true } },
        instruments: { include: { instrument: true } },
        genres: { include: { genre: true } },
      },
    }),
    db.musicianProfile.count({ where }),
  ]);

  const totalPages = Math.ceil(total / perPage);
  return { results, total, page, totalPages };
}

export async function searchBands(input: SearchInput) {
  const {
    query,
    genreIds,
    instrumentIds,
    city,
    maxDistance,
    latitude,
    longitude,
    page,
    perPage,
    sortBy,
  } = searchSchema.parse(input);

  // Build the where clause dynamically
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};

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
      { bio: { contains: query, mode: "insensitive" } },
      { name: { contains: query, mode: "insensitive" } },
      { user: { name: { contains: query, mode: "insensitive" } } },
    ];
  }

  // Determine ordering
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let orderBy: any;
  switch (sortBy) {
    case "newest":
      orderBy = { user: { createdAt: "desc" } };
      break;
    case "relevance":
    case "distance":
    default:
      orderBy = { user: { lastActiveAt: "desc" } };
      break;
  }

  const needsGeoFilter =
    maxDistance && latitude != null && longitude != null;

  if (needsGeoFilter) {
    const allResults = await db.bandProfile.findMany({
      where,
      orderBy,
      include: {
        user: { select: { id: true, name: true, image: true, createdAt: true } },
        genres: { include: { genre: true } },
        instrumentNeeds: { include: { instrument: true } },
      },
    });

    const filtered = allResults.filter((profile) => {
      if (profile.latitude == null || profile.longitude == null) return false;
      const dist = haversine(latitude!, longitude!, profile.latitude, profile.longitude);
      return dist <= maxDistance!;
    });

    const withDistance = filtered.map((profile) => ({
      ...profile,
      distance: haversine(latitude!, longitude!, profile.latitude!, profile.longitude!),
    }));

    if (sortBy === "distance") {
      withDistance.sort((a, b) => a.distance - b.distance);
    }

    const total = withDistance.length;
    const totalPages = Math.ceil(total / perPage);
    const results = withDistance.slice((page - 1) * perPage, page * perPage);

    return { results, total, page, totalPages };
  }

  const [results, total] = await Promise.all([
    db.bandProfile.findMany({
      where,
      orderBy,
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        user: { select: { id: true, name: true, image: true, createdAt: true } },
        genres: { include: { genre: true } },
        instrumentNeeds: { include: { instrument: true } },
      },
    }),
    db.bandProfile.count({ where }),
  ]);

  const totalPages = Math.ceil(total / perPage);
  return { results, total, page, totalPages };
}
