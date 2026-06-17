import { z } from "zod";

export const BIO_MIN_CHARS = 30;
const CURRENT_YEAR = new Date().getFullYear();

export const stepAboutSchema = z.object({
  city: z.string().min(2, "Unesite grad"),
  bio: z.string().min(BIO_MIN_CHARS, `Bio mora imati bar ${BIO_MIN_CHARS} karaktera`).max(2000),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  birthYear: z
    .number()
    .int()
    .min(1920, "Godina rođenja mora biti posle 1920")
    .max(CURRENT_YEAR - 5, "Nevažeća godina rođenja")
    .nullable()
    .optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]).nullable().optional(),
});

export const stepMusicSchema = z.object({
  experienceLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"], {
    message: "Izaberite nivo iskustva",
  }),
  instrumentIds: z
    .array(
      z.object({
        instrumentId: z.string(),
        skillLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"]),
        isPrimary: z.boolean(),
      }),
    )
    .min(1, "Izaberite bar jedan instrument"),
  genreIds: z.array(z.string()).min(1, "Izaberite bar jedan žanr"),
});

export const stepCollabSchema = z.object({
  lookingFor: z
    .array(z.enum(["BAND", "JAM_SESSION", "STUDIO_RECORDING", "TEACHING", "GIG", "COLLABORATION"]))
    .min(1, "Izaberite bar jednu opciju"),
  availableDays: z.array(z.number().min(0).max(6)).default([]),
  equipment: z.string().max(500).optional(),
});

export const stepMediaSchema = z.object({
  phone: z.string().max(30).optional(),
  websiteUrl: z.preprocess(
    (v) => (typeof v === "string" && v.startsWith("http") ? v : undefined),
    z.string().url().optional(),
  ),
  instagramHandle: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  youtubeUrl: z.preprocess(
    (v) => (typeof v === "string" && v.startsWith("http") ? v : undefined),
    z.string().url().optional(),
  ),
  tiktokHandle: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  // Per-kontakt vidljivost (switch u formi šalje konkretnu vrednost).
  phonePublic: z.boolean().optional(),
  websitePublic: z.boolean().optional(),
  instagramPublic: z.boolean().optional(),
  youtubePublic: z.boolean().optional(),
  tiktokPublic: z.boolean().optional(),
});

export type StepNumber = 1 | 2 | 3 | 4;

export interface OnboardingProfileSnapshot {
  city: string | null;
  bio: string | null;
  experienceLevel: string | null;
  instrumentCount: number;
  genreCount: number;
  lookingFor: string[];
}

export function getInitialStep(snapshot: OnboardingProfileSnapshot | null): StepNumber {
  if (!snapshot) return 1;
  const { city, bio, experienceLevel, instrumentCount, genreCount, lookingFor } = snapshot;

  if (!city || !bio || bio.length < BIO_MIN_CHARS) return 1;
  if (!experienceLevel || instrumentCount === 0 || genreCount === 0) return 2;
  if (lookingFor.length === 0) return 3;
  return 4;
}
