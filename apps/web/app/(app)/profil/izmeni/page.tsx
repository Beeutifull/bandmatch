import { redirect } from "next/navigation";
import { getGenres, getInstruments, getMyProfile } from "@/actions/profile";
import { MediaShowcaseEditor } from "@/components/profile/media-showcase-editor";
import { MusicianForm } from "@/components/profile/musician-form";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function EditProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const [genres, instruments, profile, allMedia] = await Promise.all([
    getGenres(),
    getInstruments(),
    getMyProfile(),
    db.media.findMany({
      where: { userId: session.user.id },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const mapItem = (m: (typeof allMedia)[number]) => ({
    id: m.id,
    type: m.type as "VIDEO" | "IMAGE" | "AUDIO",
    status: m.status as "UPLOADING" | "PROCESSING" | "READY" | "FAILED",
    url: m.url,
    thumbnailUrl: m.thumbnailUrl,
    duration: m.duration,
    featured: m.featured,
    errorMessage: m.errorMessage,
  });

  const videos = allMedia.filter((m) => m.type === "VIDEO").map(mapItem);
  const images = allMedia.filter((m) => m.type === "IMAGE").map(mapItem);

  return (
    <div className="relative isolate space-y-6">
      <GlassBackdrop />
      <h1 className="text-2xl font-bold">
        {profile?.musicianProfile ? "Izmeni profil" : "Napravi profil"}
      </h1>
      <MusicianForm
        genres={genres}
        instruments={instruments}
        existing={profile?.musicianProfile}
        user={{
          name: profile?.name ?? "",
          image: profile?.image ?? null,
          birthYear: profile?.birthYear ?? null,
          gender: profile?.gender ?? null,
        }}
        afterBasicInfo={<MediaShowcaseEditor videos={videos} images={images} />}
      />
    </div>
  );
}
