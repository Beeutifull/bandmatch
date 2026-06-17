import { redirect } from "next/navigation";
import { getGenres, getInstruments } from "@/actions/profile";
import { Wizard, type WizardInitialData } from "@/components/onboarding/wizard";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getInitialStep } from "@/lib/onboarding";

type StepCollabLookingFor = ("BAND" | "JAM_SESSION" | "STUDIO_RECORDING" | "TEACHING" | "GIG" | "COLLABORATION")[];

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/prijava?callbackUrl=/onboarding");

  const [user, instruments, genres] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      include: {
        musicianProfile: {
          include: {
            instruments: true,
            genres: true,
          },
        },
      },
    }),
    getInstruments(),
    getGenres(),
  ]);

  if (!user) redirect("/prijava");

  if (user.musicianProfile?.onboardingCompletedAt) {
    redirect("/dashboard");
  }

  const p = user.musicianProfile;

  const initialStep = getInitialStep(
    p
      ? {
          city: p.city,
          bio: p.bio,
          experienceLevel: p.experienceLevel,
          instrumentCount: p.instruments.length,
          genreCount: p.genres.length,
          lookingFor: p.lookingFor,
        }
      : null,
  );

  const initialData: WizardInitialData = {
    about: {
      city: p?.city ?? "",
      bio: p?.bio ?? "",
      birthYear: user.birthYear ?? null,
      gender: user.gender ?? null,
    },
    music: {
      experienceLevel: p?.experienceLevel ?? "",
      instrumentIds:
        p?.instruments.map((i) => ({
          instrumentId: i.instrumentId,
          skillLevel: i.skillLevel,
          isPrimary: i.isPrimary,
        })) ?? [],
      genreIds: p?.genres.map((g) => g.genreId) ?? [],
    },
    collab: {
      lookingFor: (p?.lookingFor ?? []) as StepCollabLookingFor,
      availableDays: p?.availableDays ?? [],
      equipment: p?.equipment ?? "",
    },
    media: {
      phone: p?.phone ?? "",
      websiteUrl: p?.websiteUrl ?? "",
      instagramHandle: p?.instagramHandle ?? "",
      youtubeUrl: p?.youtubeUrl ?? "",
      tiktokHandle: p?.tiktokHandle ?? "",
      phonePublic: p?.phonePublic ?? false,
      websitePublic: p?.websitePublic ?? true,
      instagramPublic: p?.instagramPublic ?? true,
      youtubePublic: p?.youtubePublic ?? true,
      tiktokPublic: p?.tiktokPublic ?? true,
    },
  };

  return (
    <Wizard
      initialStep={initialStep}
      initialData={initialData}
      userName={user.name}
      instruments={instruments}
      genres={genres}
    />
  );
}
