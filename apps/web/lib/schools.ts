import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { PUBLIC_USER_SELECT } from "@/lib/db-selects";

// Serverski helperi za škole partnere. Namerno NIJE "use server" fajl:
// ništa odavde ne sme da postane javna server akcija.

/** Bez 0/O i 1/I/L, da se kod lako prepiše sa papira ili ekrana. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_GROUP = 4;

/**
 * Kod oblika XXXX-XXXX iz kriptografskog generatora (randomInt nema modulo bias).
 * 31^8 ≈ 8,5 × 10^11 kombinacija; uz rate limit na unos, pogađanje nije izvodljivo.
 */
export function generateSchoolCode(): string {
  let raw = "";
  for (let i = 0; i < CODE_GROUP * 2; i++) {
    raw += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return `${raw.slice(0, CODE_GROUP)}-${raw.slice(CODE_GROUP)}`;
}

/**
 * Normalizuj ono što polaznik upiše: velika slova, bez razmaka i crtica.
 * Vraća kanonski oblik XXXX-XXXX ili null ako ne može biti važeći kod.
 */
export function normalizeSchoolCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[\s-]/g, "");
  if (raw.length !== CODE_GROUP * 2) return null;
  for (const ch of raw) {
    if (!CODE_ALPHABET.includes(ch)) return null;
  }
  return `${raw.slice(0, CODE_GROUP)}-${raw.slice(CODE_GROUP)}`;
}

/** "SuperVoice & Peg Art Studio" → "supervoice-peg-art-studio" (latinica bez dijakritika). */
export function slugifySchoolName(name: string): string {
  return name
    .toLowerCase()
    .replace(/đ/g, "dj")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function uniqueSchoolSlug(name: string): Promise<string> {
  const base = slugifySchoolName(name) || "skola";
  for (let i = 1; i < 50; i++) {
    const candidate = i === 1 ? base : `${base}-${i}`;
    const taken = await db.schoolPartner.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!taken) return candidate;
  }
  return `${base}-${Date.now()}`;
}

export type SchoolCodeStatus = "unused" | "used" | "revoked" | "expired";

export function schoolCodeStatus(c: {
  usedAt: Date | null;
  revokedAt: Date | null;
  expiresAt: Date | null;
}): SchoolCodeStatus {
  if (c.usedAt) return "used";
  if (c.revokedAt) return "revoked";
  if (c.expiresAt && c.expiresAt <= new Date()) return "expired";
  return "unused";
}

/** Lista škola za super admina, sa brojačima. */
export async function listSchoolsForAdmin() {
  const [schools, unused] = await Promise.all([
    db.schoolPartner.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        isActive: true,
        _count: { select: { staff: true, verifications: true } },
      },
    }),
    db.schoolCode.groupBy({
      by: ["schoolId"],
      where: {
        usedAt: null,
        revokedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      _count: { _all: true },
    }),
  ]);
  const unusedBySchool = new Map(unused.map((u) => [u.schoolId, u._count._all]));
  return schools.map((s) => ({ ...s, unusedCodes: unusedBySchool.get(s.id) ?? 0 }));
}

const CODES_PAGE_SIZE = 100;
// Škola može imati hiljade polaznika: bez limita stranica je imala desetine MB.
const STUDENTS_PAGE_SIZE = 100;

/** Sve što stranica jedne škole prikazuje. Poziva se tek posle requireSchoolManager. */
export async function getSchoolAdminData(schoolId: string, studentQuery?: string) {
  const now = new Date();
  const q = studentQuery?.trim().slice(0, 80);
  const [school, staff, codes, counts, students, studentCount] = await Promise.all([
    db.schoolPartner.findUnique({
      where: { id: schoolId },
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        websiteUrl: true,
        description: true,
        isActive: true,
      },
    }),
    db.user.findMany({
      where: { staffSchoolId: schoolId },
      select: { id: true, name: true, email: true, image: true },
      orderBy: { name: "asc" },
    }),
    db.schoolCode.findMany({
      where: { schoolId },
      orderBy: { createdAt: "desc" },
      take: CODES_PAGE_SIZE,
      select: {
        id: true,
        code: true,
        program: true,
        createdAt: true,
        expiresAt: true,
        usedAt: true,
        revokedAt: true,
        usedBy: { select: { id: true, name: true } },
      },
    }),
    db.$queryRaw<{ unused: number; used: number; revoked: number; expired: number }[]>`
      SELECT
        count(*) FILTER (WHERE used_at IS NULL AND revoked_at IS NULL
                         AND (expires_at IS NULL OR expires_at > ${now}))::int AS unused,
        count(*) FILTER (WHERE used_at IS NOT NULL)::int AS used,
        count(*) FILTER (WHERE used_at IS NULL AND revoked_at IS NOT NULL)::int AS revoked,
        count(*) FILTER (WHERE used_at IS NULL AND revoked_at IS NULL
                         AND expires_at <= ${now})::int AS expired
      FROM school_code
      WHERE school_id = ${schoolId}
    `,
    db.schoolVerification.findMany({
      where: {
        schoolId,
        ...(q ? { user: { name: { contains: q, mode: "insensitive" as const } } } : {}),
      },
      orderBy: { verifiedAt: "desc" },
      take: STUDENTS_PAGE_SIZE,
      select: {
        id: true,
        program: true,
        verifiedAt: true,
        code: true,
        user: { select: { id: true, name: true, image: true } },
      },
    }),
    db.schoolVerification.count({ where: { schoolId } }),
  ]);
  if (!school) return null;
  return {
    school,
    staff,
    codes: codes.map((c) => ({ ...c, status: schoolCodeStatus(c) })),
    codeCounts: counts[0] ?? { unused: 0, used: 0, revoked: 0, expired: 0 },
    students,
    studentCount,
    studentQuery: q ?? "",
    studentsPageSize: STUDENTS_PAGE_SIZE,
    codesPageSize: CODES_PAGE_SIZE,
  };
}

const PUBLIC_STUDENTS_LIMIT = 60;

/**
 * Sve što javna stranica škole prikazuje: podaci škole, polaznici sa
 * programom, ukupan broj, programi i nadolazeći događaji polaznika.
 * Samo aktivne škole i samo javna polja korisnika.
 */
export async function getPublicSchool(slug: string) {
  const school = await db.schoolPartner.findFirst({
    where: { slug, isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      city: true,
      description: true,
      websiteUrl: true,
      logoUrl: true,
    },
  });
  if (!school) return null;

  const visible = { schoolId: school.id, user: { bannedAt: null } };
  const [students, studentCount, programRows, events] = await Promise.all([
    db.schoolVerification.findMany({
      where: visible,
      orderBy: { verifiedAt: "desc" },
      take: PUBLIC_STUDENTS_LIMIT,
      select: {
        program: true,
        user: {
          select: {
            ...PUBLIC_USER_SELECT,
            musicianProfile: {
              select: {
                city: true,
                instruments: {
                  where: { isPrimary: true },
                  take: 1,
                  select: { instrument: { select: { name: true } } },
                },
              },
            },
          },
        },
      },
    }),
    db.schoolVerification.count({ where: visible }),
    db.schoolVerification.groupBy({
      by: ["program"],
      where: { ...visible, program: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { program: "desc" } },
    }),
    db.event.findMany({
      where: {
        startsAt: { gte: new Date() },
        cancelledAt: null,
        // Događaji polaznika i događaji koje objavi osoblje škole.
        creator: {
          bannedAt: null,
          OR: [{ schoolVerification: { schoolId: school.id } }, { staffSchoolId: school.id }],
        },
      },
      orderBy: { startsAt: "asc" },
      take: 3,
      select: { id: true, title: true, type: true, venue: true, city: true, startsAt: true },
    }),
  ]);

  return {
    school,
    students,
    studentCount,
    programs: programRows.flatMap((r) => (r.program ? [r.program] : [])),
    events,
  };
}
