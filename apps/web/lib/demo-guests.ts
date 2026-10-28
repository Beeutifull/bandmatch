import { z } from "zod";

/**
 * Nalozi za goste demoa (npr. ljudi kojima se aplikacija prezentuje). Prava imena
 * se nikad ne komituju: dolaze iz env-a DEMO_GUESTS kao JSON niz. Email mora da se
 * završava na @bandmatch.test, da bi ih `unseedDemo` posle demoa obrisao.
 */
const demoGuestSchema = z.object({
  // Prijava traži email malim slovima, pa ga tako i čuvamo.
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .refine((e) => e.endsWith("@bandmatch.test"), "email mora da se završava na @bandmatch.test"),
  name: z.string().min(2).max(80),
  password: z.string().min(8).max(100),
  role: z.enum(["VOCAL", "GUITAR", "BEGINNER_DRUMS"]),
  gender: z.enum(["MALE", "FEMALE"]),
  city: z.string().min(2).max(80),
  bio: z.string().max(1000),
  image: z.string().url().startsWith("https://").optional(),
  youtubeUrl: z.string().url().startsWith("https://").optional(),
});

export type DemoGuest = z.infer<typeof demoGuestSchema>;

/** Parsira DEMO_GUESTS. Neispravni gosti se preskaču uz poruku, ispravni ostaju. */
export function parseDemoGuests(raw: string | undefined): {
  guests: DemoGuest[];
  errors: string[];
} {
  if (!raw?.trim()) return { guests: [], errors: [] };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { guests: [], errors: ["DEMO_GUESTS nije ispravan JSON"] };
  }
  if (!Array.isArray(data)) return { guests: [], errors: ["DEMO_GUESTS mora biti JSON niz"] };

  const guests: DemoGuest[] = [];
  const errors: string[] = [];
  data.forEach((item, i) => {
    const r = demoGuestSchema.safeParse(item);
    if (r.success) guests.push(r.data);
    else
      errors.push(
        `gost #${i + 1}: ${r.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ")}`,
      );
  });
  return { guests, errors };
}
