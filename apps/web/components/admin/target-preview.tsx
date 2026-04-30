import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import type { ReportTargetType } from "@prisma/client";

export async function TargetPreview({
  targetType,
  targetId,
}: {
  targetType: ReportTargetType;
  targetId: string;
}) {
  switch (targetType) {
    case "USER": {
      const user = await db.user.findUnique({
        where: { id: targetId },
        select: {
          id: true,
          name: true,
          image: true,
          musicianProfile: { select: { city: true, bio: true } },
        },
      });
      if (!user) return <p className="text-muted-foreground">User obrisan ili nedostupan.</p>;
      return (
        <Link
          href={`/admin/korisnici/${user.id}`}
          className="flex gap-3 p-3 border rounded-md hover:bg-secondary/50"
        >
          {user.image ? (
            <Image src={user.image} alt="" width={48} height={48} className="rounded-full" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-secondary" />
          )}
          <div className="min-w-0">
            <p className="font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.musicianProfile?.city}</p>
            {user.musicianProfile?.bio ? (
              <p className="text-sm mt-1 line-clamp-2">{user.musicianProfile.bio}</p>
            ) : null}
          </div>
        </Link>
      );
    }
    case "MEDIA": {
      const media = await db.media.findUnique({
        where: { id: targetId },
        select: { url: true, thumbnailUrl: true, type: true, title: true, hiddenAt: true },
      });
      if (!media) return <p className="text-muted-foreground">Media obrisana.</p>;
      const previewUrl = media.type === "IMAGE" ? media.url : media.thumbnailUrl;
      return (
        <div className="border rounded-md p-3">
          <div className="aspect-video bg-secondary rounded overflow-hidden relative">
            {previewUrl ? (
              <Image src={previewUrl} alt="" fill className="object-cover" sizes="400px" />
            ) : null}
          </div>
          {media.title ? <p className="text-sm mt-2">{media.title}</p> : null}
          {media.hiddenAt ? (
            <p className="text-xs text-muted-foreground mt-1">Već sakriveno.</p>
          ) : null}
        </div>
      );
    }
    case "REVIEW": {
      const review = await db.review.findUnique({
        where: { id: targetId },
        select: {
          rating: true,
          text: true,
          hiddenAt: true,
          reviewer: { select: { name: true } },
        },
      });
      if (!review) return <p className="text-muted-foreground">Recenzija obrisana.</p>;
      return (
        <div className="border rounded-md p-3">
          <p className="text-sm">⭐ {review.rating} — {review.reviewer.name}</p>
          {review.text ? <p className="text-sm mt-1">{review.text}</p> : null}
          {review.hiddenAt ? (
            <p className="text-xs text-muted-foreground mt-1">Već sakriveno.</p>
          ) : null}
        </div>
      );
    }
    case "EVENT": {
      const event = await db.event.findUnique({
        where: { id: targetId },
        select: { title: true, type: true, city: true, startsAt: true, cancelledAt: true },
      });
      if (!event) return <p className="text-muted-foreground">Događaj obrisan.</p>;
      return (
        <div className="border rounded-md p-3">
          <p className="font-medium">{event.title}</p>
          <p className="text-xs text-muted-foreground">
            {event.type} · {event.city}
          </p>
          {event.cancelledAt ? (
            <p className="text-xs text-muted-foreground mt-1">Već otkazan.</p>
          ) : null}
        </div>
      );
    }
  }
}
