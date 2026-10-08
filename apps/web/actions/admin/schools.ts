"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAdminAction, requireSchoolManager, requireSuperAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { generateSchoolCode, uniqueSchoolSlug } from "@/lib/schools";

// Akcije vraćaju { error } umesto da bacaju grešku: Next u produkciji zamenjuje
// poruke bačenih grešaka generičkim tekstom, a ovde korisnik mora da vidi zašto.
type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const schoolSchema = z.object({
  name: z.string().trim().min(2, "Naziv mora imati bar 2 karaktera").max(100),
  city: z.string().trim().min(2, "Unesi grad").max(80),
  websiteUrl: z
    .string()
    .trim()
    .max(200)
    .url("Neispravan link")
    .refine((u) => /^https?:\/\//i.test(u), "Link mora počinjati sa http:// ili https://")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  description: z.string().trim().max(1000).optional(),
});

function firstIssue(err: z.ZodError): string {
  return err.issues[0]?.message ?? "Neispravni podaci";
}

function revalidateSchool(schoolId: string, slug?: string) {
  revalidatePath("/admin/skole");
  revalidatePath(`/admin/skole/${schoolId}`);
  if (slug) revalidatePath(`/skola/${slug}`);
}

// ── Super admin: škole i osoblje ────────────────────────────────────────

export async function createSchool(input: unknown): Promise<Result<{ id: string }>> {
  const admin = await requireSuperAdmin();
  const parsed = schoolSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  const slug = await uniqueSchoolSlug(parsed.data.name);
  const school = await db.$transaction(async (tx) => {
    const created = await tx.schoolPartner.create({
      data: { ...parsed.data, slug, description: parsed.data.description || null },
      select: { id: true },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "SCHOOL_CREATE",
      target: { type: "school", id: created.id },
      metadata: { name: parsed.data.name, slug },
      tx,
    });
    return created;
  });
  revalidateSchool(school.id, slug);
  return { ok: true, id: school.id };
}

export async function updateSchool(schoolId: string, input: unknown): Promise<Result> {
  const admin = await requireSuperAdmin();
  const parsed = schoolSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  const school = await db.schoolPartner.update({
    where: { id: schoolId },
    data: {
      ...parsed.data,
      websiteUrl: parsed.data.websiteUrl ?? null,
      description: parsed.data.description || null,
    },
    select: { slug: true },
  });
  await logAdminAction({
    actorId: admin.id,
    action: "SCHOOL_UPDATE",
    target: { type: "school", id: schoolId },
  });
  revalidateSchool(schoolId, school.slug);
  return { ok: true };
}

export async function setSchoolActive(schoolId: string, isActive: boolean): Promise<Result> {
  const admin = await requireSuperAdmin();
  const school = await db.schoolPartner.update({
    where: { id: schoolId },
    data: { isActive },
    select: { slug: true },
  });
  await logAdminAction({
    actorId: admin.id,
    action: "SCHOOL_UPDATE",
    target: { type: "school", id: schoolId },
    metadata: { isActive },
  });
  revalidateSchool(schoolId, school.slug);
  return { ok: true };
}

export async function addSchoolStaff(schoolId: string, emailInput: string): Promise<Result> {
  const admin = await requireSuperAdmin();
  const email = z.string().trim().toLowerCase().email().max(254).safeParse(emailInput);
  if (!email.success) return { ok: false, error: "Unesi ispravan email" };

  const user = await db.user.findUnique({
    where: { email: email.data },
    select: { id: true, isAdmin: true, bannedAt: true, staffSchoolId: true },
  });
  if (!user) {
    return {
      ok: false,
      error: "Ne postoji nalog sa tim emailom. Osoba prvo mora da se registruje.",
    };
  }
  if (user.bannedAt) return { ok: false, error: "Nalog je banovan." };
  if (user.isAdmin) return { ok: false, error: "Super admin već ima pristup svim školama." };
  if (user.staffSchoolId === schoolId) return { ok: false, error: "Već je osoblje ove škole." };
  if (user.staffSchoolId) {
    return { ok: false, error: "Ova osoba je već osoblje druge škole. Prvo je ukloni tamo." };
  }

  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { staffSchoolId: schoolId } });
    await logAdminAction({
      actorId: admin.id,
      action: "SCHOOL_STAFF_ADD",
      target: { type: "school", id: schoolId },
      metadata: { userId: user.id },
      tx,
    });
  });
  revalidateSchool(schoolId);
  return { ok: true };
}

export async function removeSchoolStaff(schoolId: string, userId: string): Promise<Result> {
  const admin = await requireSuperAdmin();
  const { count } = await db.user.updateMany({
    where: { id: userId, staffSchoolId: schoolId },
    data: { staffSchoolId: null },
  });
  if (count === 0) return { ok: false, error: "Ova osoba nije osoblje škole." };
  await logAdminAction({
    actorId: admin.id,
    action: "SCHOOL_STAFF_REMOVE",
    target: { type: "school", id: schoolId },
    metadata: { userId },
  });
  revalidateSchool(schoolId);
  return { ok: true };
}

// ── Super admin ili osoblje te škole: kodovi i polaznici ───────────────

const generateSchema = z.object({
  count: z.coerce.number().int().min(1, "Najmanje 1 kod").max(100, "Najviše 100 kodova odjednom"),
  program: z.string().trim().max(60).optional(),
  validDays: z.coerce.number().int().min(1).max(365).optional(),
});

export async function generateSchoolCodes(
  schoolId: string,
  input: unknown,
): Promise<Result<{ codes: string[] }>> {
  const user = await requireSchoolManager(schoolId);
  const parsed = generateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  const { success } = rateLimit(`school-codes:${user.id}`, 20, 60 * 60 * 1000);
  if (!success) return { ok: false, error: "Previše generisanja. Pokušaj ponovo za sat vremena." };

  const school = await db.schoolPartner.findUnique({
    where: { id: schoolId },
    select: { isActive: true },
  });
  if (!school?.isActive) return { ok: false, error: "Škola nije aktivna." };

  const { count, program, validDays } = parsed.data;
  const expiresAt = validDays ? new Date(Date.now() + validDays * 24 * 60 * 60 * 1000) : null;

  // Sudar dva koda je praktično nemoguć (31^8), ali skipDuplicates + dopuna
  // garantuje tačan broj bez greške na unique indeksu.
  const created: string[] = [];
  for (let attempt = 0; attempt < 3 && created.length < count; attempt++) {
    const batch = Array.from({ length: count - created.length }, generateSchoolCode);
    await db.schoolCode.createMany({
      data: batch.map((code) => ({
        code,
        schoolId,
        program: program || null,
        createdById: user.id,
        expiresAt,
      })),
      skipDuplicates: true,
    });
    const stored = await db.schoolCode.findMany({
      where: { code: { in: batch }, schoolId },
      select: { code: true },
    });
    created.push(...stored.map((s) => s.code));
  }

  await logAdminAction({
    actorId: user.id,
    action: "SCHOOL_CODES_CREATE",
    target: { type: "school", id: schoolId },
    metadata: { count: created.length, program: program ?? null, validDays: validDays ?? null },
  });
  revalidateSchool(schoolId);
  return { ok: true, codes: created };
}

export async function revokeSchoolCode(codeId: string): Promise<Result> {
  const code = await db.schoolCode.findUnique({
    where: { id: codeId },
    select: { schoolId: true },
  });
  // Ista 404 putanja za nepostojeći kod i tuđu školu: ne odaje da kod postoji.
  const user = await requireSchoolManager(code?.schoolId ?? "__none__");
  if (!code) return { ok: false, error: "Kod ne postoji." };

  const { count } = await db.schoolCode.updateMany({
    where: { id: codeId, usedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (count === 0) return { ok: false, error: "Kod je već iskorišćen ili opozvan." };

  await logAdminAction({
    actorId: user.id,
    action: "SCHOOL_CODE_REVOKE",
    target: { type: "school_code", id: codeId },
    metadata: { schoolId: code.schoolId },
  });
  revalidateSchool(code.schoolId);
  return { ok: true };
}

export async function revokeSchoolVerification(verificationId: string): Promise<Result> {
  const verification = await db.schoolVerification.findUnique({
    where: { id: verificationId },
    select: { schoolId: true, userId: true, user: { select: { id: true } } },
  });
  const user = await requireSchoolManager(verification?.schoolId ?? "__none__");
  if (!verification) return { ok: false, error: "Verifikacija ne postoji." };

  await db.$transaction(async (tx) => {
    await tx.schoolVerification.delete({ where: { id: verificationId } });
    await logAdminAction({
      actorId: user.id,
      action: "SCHOOL_VERIFICATION_REVOKE",
      target: { type: "school_verification", id: verificationId },
      metadata: { schoolId: verification.schoolId, userId: verification.userId },
      tx,
    });
  });
  revalidateSchool(verification.schoolId);
  revalidatePath(`/profil/${verification.userId}`);
  return { ok: true };
}
