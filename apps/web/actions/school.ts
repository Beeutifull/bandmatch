"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { PUBLIC_USER_SELECT } from "@/lib/db-selects";
import { createNotification } from "@/lib/notifications";
import { rateLimit } from "@/lib/rate-limit";
import { normalizeSchoolCode } from "@/lib/schools";

export async function getSchoolBySlug(slug: string) {
  // Javna stranica škole: samo aktivne škole i samo javna polja polaznika.
  return db.schoolPartner.findFirst({
    where: { slug, isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      city: true,
      description: true,
      websiteUrl: true,
      logoUrl: true,
      verifications: {
        where: { user: { bannedAt: null } },
        orderBy: { verifiedAt: "desc" },
        take: 60,
        select: {
          user: {
            select: {
              ...PUBLIC_USER_SELECT,
              musicianProfile: {
                select: {
                  genres: { take: 2, select: { genreId: true, genre: { select: { name: true } } } },
                },
              },
            },
          },
        },
      },
    },
  });
}

type VerifyResult = { ok: true; schoolName: string } | { ok: false; error: string };

const INVALID_CODE = "Kod nije važeći, istekao je ili je već iskorišćen.";

/**
 * Polaznik unosi kod koji je dobio od škole. Kod mora postojati u tabeli
 * izdatih kodova, pripadati ovoj školi, biti neiskorišćen, neopozvan i
 * neistekao. Potrošnja je atomska: updateMany sa uslovom usedAt = null
 * znači da dva istovremena zahteva ne mogu iskoristiti isti kod.
 */
export async function verifyStudentCode(input: string, schoolSlug: string): Promise<VerifyResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Prijavi se da bi uneo kod." };
  const userId = session.user.id;

  // Pogađanje kodova: 10 pokušaja na 15 minuta po korisniku.
  const { success } = rateLimit(`school-verify:${userId}`, 10, 15 * 60 * 1000);
  if (!success) return { ok: false, error: "Previše pokušaja. Pokušaj ponovo za 15 minuta." };

  const code = normalizeSchoolCode(input ?? "");
  if (!code) return { ok: false, error: "Kod ima oblik XXXX-XXXX." };

  const existing = await db.schoolVerification.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (existing) return { ok: false, error: "Već si verifikovan." };

  const now = new Date();
  // Dva koda poslata istovremeno: drugi insert pada na unique(user_id). Tada se
  // transakcija vraća (kod ostaje slobodan), a korisnik dobija poruku, ne 500.
  const result = await db
    .$transaction(async (tx) => {
      const found = await tx.schoolCode.findUnique({
        where: { code },
        select: {
          id: true,
          program: true,
          school: { select: { id: true, name: true, slug: true, isActive: true } },
        },
      });
      if (!found || !found.school.isActive || found.school.slug !== schoolSlug) return null;

      const claimed = await tx.schoolCode.updateMany({
        where: {
          id: found.id,
          usedAt: null,
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        data: { usedAt: now, usedById: userId },
      });
      if (claimed.count === 0) return null;

      await tx.schoolVerification.create({
        data: { userId, schoolId: found.school.id, code, program: found.program },
      });
      return found.school;
    })
    .catch((err: unknown) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        return "duplicate" as const;
      }
      throw err;
    });

  if (result === "duplicate") return { ok: false, error: "Već si verifikovan." };
  if (!result) return { ok: false, error: INVALID_CODE };

  await createNotification(
    userId,
    "SCHOOL_VERIFIED",
    `Verifikacija uspešna — ${result.name}`,
    "Tvoj profil je sada verifikovan. Badge je dodat.",
    `/profil/${userId}`,
  );

  revalidatePath(`/profil/${userId}`);
  revalidatePath(`/skola/${result.slug}`);
  return { ok: true, schoolName: result.name };
}
