import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Lozinka mora imati bar 8 karaktera")
  .regex(/[A-Z]/, "Lozinka mora sadržati veliko slovo")
  .regex(/[0-9]/, "Lozinka mora sadržati broj");

export const registerSchema = z.object({
  name: z.string().min(2, "Ime mora imati bar 2 karaktera"),
  email: z.string().email("Unesite validan email"),
  password: passwordSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token je obavezan"),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Unesite trenutnu lozinku"),
  newPassword: passwordSchema,
});

export const emailChangeSchema = z.object({
  newEmail: z.string().email("Unesite validan email"),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Unesite lozinku za potvrdu"),
});

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Opcioni link. Prazno polje postaje null, da bi brisanje vrednosti u formi
 * stvarno obrisalo vrednost u bazi (undefined bi Prisma preskočila). Adresa bez
 * „https://" se dopunjava, a ono što ni tada nije adresa se odbija uz poruku,
 * umesto da se tiho odbaci.
 */
const optionalUrl = z.preprocess(
  (v) => {
    if (v === null || v === undefined) return v;
    if (typeof v !== "string") return v;
    const t = v.trim();
    if (t === "") return null;
    return /^https?:\/\//i.test(t) ? t : `https://${t}`;
  },
  z
    .string()
    .refine((u) => /^https?:\/\/[^\s/]+\.[^\s/]+(\/\S*)?$/i.test(u), "Link nije ispravan")
    .nullable()
    .optional(),
);

export const musicianProfileSchema = z.object({
  name: z.string().min(2, "Ime mora imati bar 2 karaktera").max(100, "Ime može imati najviše 100 karaktera"),
  birthYear: z
    .number()
    .int()
    .min(1920, "Godina rođenja mora biti posle 1920")
    .max(CURRENT_YEAR - 5, "Nevažeća godina rođenja")
    .nullable()
    .optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]).nullable().optional(),
  musicEducation: z
    .enum(["SELF_TAUGHT", "MUSIC_SCHOOL", "UNIVERSITY", "CONSERVATORY", "PRIVATE_LESSONS"])
    .nullable()
    .optional(),
  commitment: z.enum(["HOBBY", "PART_TIME", "PROFESSIONAL"]).nullable().optional(),
  travelRadius: z.enum(["CITY_ONLY", "REGIONAL", "COUNTRY", "INTERNATIONAL"]).nullable().optional(),
  bio: z.string().min(10, "Bio mora imati bar 10 karaktera").max(2000, "Biografija može imati najviše 2000 karaktera"),
  experienceLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"]),
  city: z.string().min(2, "Unesite grad"),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  lookingFor: z
    .array(z.enum(["BAND", "JAM_SESSION", "STUDIO_RECORDING", "TEACHING", "GIG", "COLLABORATION"]))
    .min(1, "Izaberite bar jednu opciju"),
  availableDays: z.array(z.number().min(0).max(6)),
  influences: z.string().max(1000, "Uticaji mogu imati najviše 1000 karaktera").nullable().optional(),
  equipment: z.string().max(500, "Spisak opreme je predugačak").nullable().optional(),
  phone: z.string().max(40, "Telefon je predugačak").nullable().optional(),
  websiteUrl: optionalUrl,
  instagramHandle: z.preprocess((v) => (v === "" ? null : v), z.string().nullable().optional()),
  youtubeUrl: optionalUrl,
  tiktokHandle: z.preprocess((v) => (v === "" ? null : v), z.string().nullable().optional()),
  phonePublic: z.boolean().optional(),
  websitePublic: z.boolean().optional(),
  instagramPublic: z.boolean().optional(),
  youtubePublic: z.boolean().optional(),
  tiktokPublic: z.boolean().optional(),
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

export const bandSchema = z.object({
  name: z.string().min(2, "Ime benda mora imati bar 2 karaktera"),
  bio: z
    .string()
    .min(10, "Bio mora imati bar 10 karaktera")
    .max(2000, "Opis može imati najviše 2000 karaktera"),
  city: z.string().min(2, "Unesite grad"),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  foundedYear: z.number().min(1950).max(new Date().getFullYear()).optional(),
  rehearsalFreq: z.string().optional(),
  hasGigs: z.boolean(),
  repertoireDesc: z.string().max(2000).optional(),
  phone: z.string().optional(),
  websiteUrl: z.preprocess(
    (v) => (typeof v === "string" && v.startsWith("http") ? v : undefined),
    z.string().url().optional(),
  ),
  instagramHandle: z.preprocess((v) => (v === "" ? undefined : v), z.string().optional()),
  youtubeUrl: z.preprocess(
    (v) => (typeof v === "string" && v.startsWith("http") ? v : undefined),
    z.string().url().optional(),
  ),
  genreIds: z.array(z.string()).min(1, "Izaberite bar jedan žanr"),
  instrumentNeeds: z.array(
    z.object({
      instrumentId: z.string(),
      description: z.string().optional(),
      urgency: z.enum(["LOW", "NORMAL", "HIGH"]),
    }),
  ),
});

export const messageSchema = z.object({
  content: z
    .string()
    .min(1, "Poruka ne može biti prazna")
    .max(5000, "Poruka može imati najviše 5000 karaktera"),
  conversationId: z.string(),
});

export const searchSchema = z.object({
  query: z.string().optional(),
  genreIds: z.array(z.string()).optional(),
  instrumentIds: z.array(z.string()).optional(),
  city: z.string().optional(),
  experienceLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"]).optional(),
  maxDistance: z.number().min(1).max(200).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  page: z.number().min(1).default(1),
  perPage: z.number().min(1).max(50).default(20),
  sortBy: z.enum(["relevance", "distance", "newest"]).default("relevance"),
});

export const eventSchema = z
  .object({
    title: z.string().min(3, "Naziv mora imati bar 3 karaktera").max(200, "Naziv je predugačak"),
    description: z
      .string()
      .min(10, "Opis mora imati bar 10 karaktera")
      .max(5000, "Opis može imati najviše 5000 karaktera"),
    type: z.enum(["JAM_SESSION", "REHEARSAL", "GIG", "AUDITION", "WORKSHOP"], {
      message: "Izaberi tip događaja",
    }),
    city: z.string().min(2),
    venue: z.string().optional(),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime().optional(),
    maxAttendees: z.number().min(1).optional(),
  })
  // Početak mora biti u budućnosti (tolerancija 1 min za clock-skew klijent/server).
  .refine((d) => new Date(d.startsAt).getTime() > Date.now() - 60_000, {
    message: "Datum početka mora biti u budućnosti",
    path: ["startsAt"],
  })
  // Kraj, ako je zadat, mora biti posle početka.
  .refine((d) => !d.endsAt || new Date(d.endsAt).getTime() > new Date(d.startsAt).getTime(), {
    message: "Kraj događaja mora biti posle početka",
    path: ["endsAt"],
  });

export const reviewSchema = z.object({
  reviewedId: z.string(),
  rating: z.number().min(1).max(5),
  text: z.string().max(1000).optional(),
  context: z.string().max(200).optional(),
});

export const reportSchema = z.object({
  reportedId: z.string(),
  reason: z.enum(["SPAM", "HARASSMENT", "FAKE_PROFILE", "INAPPROPRIATE_CONTENT", "OTHER"]),
  details: z.string().max(2000).optional(),
});

export const MEDIA_LIMITS = {
  MAX_VIDEOS_PER_USER: 4,
  MAX_IMAGES_PER_USER: 4,
  MAX_VIDEO_DURATION_SECONDS: 180, // 3 min
  MAX_VIDEO_SIZE_BYTES: 500 * 1024 * 1024, // 500MB sirovo (pre transcoding-a)
  MAX_IMAGE_SIZE_BYTES: 10 * 1024 * 1024,
} as const;
