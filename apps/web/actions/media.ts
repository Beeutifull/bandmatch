"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { MEDIA_PATHS } from "@/lib/media/paths";

export async function deleteMedia(
  mediaId: string,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  const media = await db.media.findUnique({ where: { id: mediaId } });
  if (!media) return { error: "Medij ne postoji" };
  if (media.userId !== session.user.id) return { error: "Nemate dozvolu" };

  // Delete files from disk (best-effort, don't fail if missing)
  await deletePhysicalFiles(media.url, media.thumbnailUrl);

  await db.media.delete({ where: { id: mediaId } });

  revalidatePath("/profil/izmeni");
  revalidatePath(`/profil/${session.user.id}`);

  return { success: true };
}

export async function reorderMedia(
  mediaIds: string[],
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  // Verify all IDs belong to user
  const userMedia = await db.media.findMany({
    where: { userId: session.user.id, id: { in: mediaIds } },
    select: { id: true },
  });
  if (userMedia.length !== mediaIds.length) {
    return { error: "Nevažeća reorder lista" };
  }

  // Update sortOrder in transaction
  await db.$transaction(
    mediaIds.map((id, index) =>
      db.media.update({ where: { id }, data: { sortOrder: index } }),
    ),
  );

  revalidatePath("/profil/izmeni");
  revalidatePath(`/profil/${session.user.id}`);

  return { success: true };
}

export async function setFeaturedMedia(
  mediaId: string | null,
): Promise<{ success: true } | { error: string }> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Niste prijavljeni" };

  // Verify ownership BEFORE mutating anything
  if (mediaId) {
    const media = await db.media.findUnique({ where: { id: mediaId } });
    if (!media || media.userId !== session.user.id) {
      return { error: "Nevažeći medij" };
    }
  }

  // Atomic: unset all current featured, set new featured (if any)
  await db.$transaction([
    db.media.updateMany({
      where: { userId: session.user.id, featured: true },
      data: { featured: false },
    }),
    ...(mediaId
      ? [db.media.update({ where: { id: mediaId }, data: { featured: true } })]
      : []),
  ]);

  revalidatePath("/profil/izmeni");
  revalidatePath(`/profil/${session.user.id}`);

  return { success: true };
}

export async function getMediaStatus(
  mediaId: string,
): Promise<{ status: string; url: string; thumbnailUrl: string | null } | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const media = await db.media.findUnique({
    where: { id: mediaId },
    select: { userId: true, status: true, url: true, thumbnailUrl: true },
  });
  if (!media || media.userId !== session.user.id) return null;

  return {
    status: media.status,
    url: media.url,
    thumbnailUrl: media.thumbnailUrl,
  };
}

async function deletePhysicalFiles(
  url: string,
  thumbnailUrl: string | null,
): Promise<void> {
  // URLs look like /api/uploads/<folder>/<filename>
  const urlToPath = (u: string): string | null => {
    const match = u.match(/^\/api\/uploads\/([^/]+)\/(.+)$/);
    if (!match) return null;
    const [, folder, fileName] = match;
    const folderMap: Record<string, string> = {
      video: MEDIA_PATHS.VIDEO_FINAL,
      "video-source": MEDIA_PATHS.VIDEO_SOURCE,
      thumbnails: MEDIA_PATHS.VIDEO_THUMBNAILS,
      images: MEDIA_PATHS.IMAGE_FINAL,
    };
    const dir = folderMap[folder];
    return dir ? path.join(dir, fileName) : null;
  };

  const main = urlToPath(url);
  if (main) await unlink(main).catch(() => undefined);

  if (thumbnailUrl) {
    const thumb = urlToPath(thumbnailUrl);
    if (thumb) await unlink(thumb).catch(() => undefined);
  }
}
