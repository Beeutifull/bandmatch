import { getGenres, getInstruments, getMyProfile } from "@/actions/profile";
import { MusicianForm } from "@/components/profile/musician-form";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function EditProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const params = await searchParams;
  const defaultStep = params.step ? parseInt(params.step as string) : undefined;

  const [genres, instruments, profile] = await Promise.all([
    getGenres(),
    getInstruments(),
    getMyProfile(),
  ]);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">
        {profile?.musicianProfile ? "Izmeni profil" : "Napravi profil"}
      </h1>
      <MusicianForm
        genres={genres}
        instruments={instruments}
        existing={profile?.musicianProfile}
        defaultStep={defaultStep}
      />
    </div>
  );
}
