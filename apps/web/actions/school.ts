"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createNotification } from "@/lib/notifications";

export async function getSchoolBySlug(slug: string) {
  return db.schoolPartner.findUnique({
    where: { slug },
    include: {
      verifications: {
        include: {
          user: {
            include: {
              musicianProfile: {
                include: { genres: { include: { genre: true } } },
              },
            },
          },
        },
      },
    },
  });
}

export async function verifyStudentCode(code: string) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  // Check if already verified
  const existingVerification = await db.schoolVerification.findUnique({
    where: { userId: session.user.id },
  });
  if (existingVerification) {
    throw new Error("Već si verifikovan");
  }

  if (!code.match(/^SV-\w{4,10}$/)) {
    throw new Error("Nevažeći kod");
  }

  // Find the school (for now, all SV- codes are SuperVoice)
  const school = await db.schoolPartner.findUnique({
    where: { slug: "supervoice" },
  });
  if (!school) throw new Error("Škola nije pronađena");

  // Check code hasn't been used
  const usedCode = await db.schoolVerification.findFirst({
    where: { code },
  });
  if (usedCode) {
    throw new Error("Kod je već iskorišćen");
  }

  await db.schoolVerification.create({
    data: {
      userId: session.user.id,
      schoolId: school.id,
      code,
      program: "Vocal",
    },
  });

  await createNotification(
    session.user.id,
    "SCHOOL_VERIFIED",
    `Verifikacija uspešna — ${school.name}`,
    "Tvoj profil je sada verifikovan. Badge je dodat.",
    `/profil/${session.user.id}`,
  );

  revalidatePath(`/profil/${session.user.id}`);
  return { success: true };
}
