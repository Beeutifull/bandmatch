"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { reviewSchema } from "@/lib/validators";
import { revalidatePath } from "next/cache";

export async function createReview(data: unknown) {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");

  const parsed = reviewSchema.parse(data);

  // Can't review yourself
  if (parsed.reviewedId === session.user.id) {
    throw new Error("Ne možeš oceniti sebe");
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
    throw new Error("Već si ocenio ovog korisnika");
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

  revalidatePath(`/profil/${parsed.reviewedId}`);
  return review;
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
