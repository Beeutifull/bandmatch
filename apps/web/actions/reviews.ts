"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createNotification } from "@/lib/notifications";
import { reviewSchema } from "@/lib/validators";

export async function createReview(data: unknown) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = reviewSchema.parse(data);

  // Can't review yourself
  if (parsed.reviewedId === session.user.id) {
    return { error: "Ne možeš oceniti sebe" };
  }

  // Check if already reviewed
  const existing = await db.review.findUnique({
    where: {
      reviewerId_reviewedId: {
        reviewerId: session.user.id,
        reviewedId: parsed.reviewedId,
      },
    },
  });

  if (existing) {
    return { error: "Već si ocenio ovog korisnika" };
  }

  const review = await db.review.create({
    data: {
      reviewerId: session.user.id,
      reviewedId: parsed.reviewedId,
      rating: parsed.rating,
      text: parsed.text,
      context: parsed.context,
    },
  });

  await createNotification(
    parsed.reviewedId,
    "REVIEW_RECEIVED",
    `Nova ocena (${parsed.rating}/5)`,
    parsed.text?.substring(0, 100) || "Stigla ti je nova ocena",
    `/profil/${parsed.reviewedId}`,
  );

  revalidatePath(`/profil/${parsed.reviewedId}`);
  return { ok: true as const, review };
}

export async function hasReviewed(reviewedId: string) {
  const session = await auth();
  if (!session?.user) return false;

  const review = await db.review.findUnique({
    where: {
      reviewerId_reviewedId: {
        reviewerId: session.user.id,
        reviewedId,
      },
    },
  });

  return !!review;
}
