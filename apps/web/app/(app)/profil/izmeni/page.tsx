import { getGenres, getInstruments, getMyProfile } from "@/actions/profile";
import { MusicianForm } from "@/components/profile/musician-form";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function EditProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const [genres, instruments, profile] = await Promise.all([
    getGenres(),
    getInstruments(),
    getMyProfile(),
  ]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-3xl font-black">
        {profile?.musicianProfile
          ? "Izmeni profil"
          : "Napravi profil"}
      </h1>
      <MusicianForm
        genres={genres}
        instruments={instruments}
        existing={profile?.musicianProfile}
      />
    </div>
  );
}
