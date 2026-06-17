"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { completeOnboarding, saveOnboardingStep } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { ProgressHeader } from "@/components/onboarding/progress-header";
import { StepAbout, type StepAboutData } from "@/components/onboarding/steps/step-about";
import { StepCollab, type StepCollabData } from "@/components/onboarding/steps/step-collab";
import { StepMedia, type StepMediaData } from "@/components/onboarding/steps/step-media";
import { StepMusic, type StepMusicData } from "@/components/onboarding/steps/step-music";
import {
  stepAboutSchema,
  stepCollabSchema,
  stepMediaSchema,
  stepMusicSchema,
  type StepNumber,
} from "@/lib/onboarding";

export interface WizardInitialData {
  about: Partial<StepAboutData>;
  music: Partial<StepMusicData>;
  collab: Partial<StepCollabData>;
  media: Partial<StepMediaData>;
}

interface Props {
  initialStep: StepNumber;
  initialData: WizardInitialData;
  userName: string;
  instruments: { id: string; name: string; category: string | null }[];
  genres: { id: string; name: string }[];
}

type ErrorMap = Record<string, string>;

function zodErrorsToMap(err: z.ZodError): ErrorMap {
  const out: ErrorMap = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function Wizard({ initialStep, initialData, userName, instruments, genres }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<StepNumber>(initialStep);
  const [about, setAbout] = useState<StepAboutData>({
    city: initialData.about.city ?? "",
    bio: initialData.about.bio ?? "",
    birthYear: initialData.about.birthYear ?? null,
    gender: initialData.about.gender ?? null,
  });
  const [music, setMusic] = useState<StepMusicData>({
    experienceLevel: initialData.music.experienceLevel ?? "",
    instrumentIds: initialData.music.instrumentIds ?? [],
    genreIds: initialData.music.genreIds ?? [],
  });
  const [collab, setCollab] = useState<StepCollabData>({
    lookingFor: initialData.collab.lookingFor ?? [],
    availableDays: initialData.collab.availableDays ?? [],
    equipment: initialData.collab.equipment ?? "",
  });
  const [media, setMedia] = useState<StepMediaData>({
    phone: initialData.media.phone ?? "",
    websiteUrl: initialData.media.websiteUrl ?? "",
    instagramHandle: initialData.media.instagramHandle ?? "",
    youtubeUrl: initialData.media.youtubeUrl ?? "",
    tiktokHandle: initialData.media.tiktokHandle ?? "",
    phonePublic: initialData.media.phonePublic ?? false,
    websitePublic: initialData.media.websitePublic ?? true,
    instagramPublic: initialData.media.instagramPublic ?? true,
    youtubePublic: initialData.media.youtubePublic ?? true,
    tiktokPublic: initialData.media.tiktokPublic ?? true,
  });
  const [errors, setErrors] = useState<ErrorMap>({});
  const [isPending, startTransition] = useTransition();

  const handleNext = () => {
    setErrors({});

    if (step === 1) {
      const res = stepAboutSchema.safeParse(about);
      if (!res.success) {
        const map = zodErrorsToMap(res.error);
        setErrors(map);
        toast.error("Popuni obavezna polja", {
          description: Object.values(map).join(", "),
        });
        return;
      }
      startTransition(async () => {
        const r = await saveOnboardingStep(1, res.data);
        if ("error" in r) {
          toast.error(r.error);
          return;
        }
        setStep(2);
      });
    } else if (step === 2) {
      const res = stepMusicSchema.safeParse(music);
      if (!res.success) {
        const map = zodErrorsToMap(res.error);
        setErrors(map);
        toast.error("Popuni obavezna polja", {
          description: Object.values(map).join(", "),
        });
        return;
      }
      startTransition(async () => {
        const r = await saveOnboardingStep(2, res.data);
        if ("error" in r) {
          toast.error(r.error);
          return;
        }
        setStep(3);
      });
    } else if (step === 3) {
      const res = stepCollabSchema.safeParse(collab);
      if (!res.success) {
        const map = zodErrorsToMap(res.error);
        setErrors(map);
        toast.error("Popuni obavezna polja", {
          description: Object.values(map).join(", "),
        });
        return;
      }
      startTransition(async () => {
        const r = await saveOnboardingStep(3, res.data);
        if ("error" in r) {
          toast.error(r.error);
          return;
        }
        setStep(4);
      });
    } else {
      handleFinish();
    }
  };

  const handleFinish = (skip = false) => {
    startTransition(async () => {
      if (!skip) {
        const res = stepMediaSchema.safeParse(media);
        if (!res.success) {
          const map = zodErrorsToMap(res.error);
          setErrors(map);
          toast.error("Proveri linkove", {
            description: Object.values(map).join(", "),
          });
          return;
        }
        const saved = await saveOnboardingStep(4, res.data);
        if ("error" in saved) {
          toast.error(saved.error);
          return;
        }
      }
      const done = await completeOnboarding();
      if ("error" in done) {
        toast.error(done.error);
        return;
      }
      toast.success("Profil je spreman!");
      router.push("/dashboard");
    });
  };

  const handleBack = () => {
    setErrors({});
    if (step > 1) setStep((step - 1) as StepNumber);
  };

  return (
    <div className="min-h-screen">
      <ProgressHeader currentStep={step} />
      <div className="mx-auto max-w-3xl px-4 py-8">
        {step === 1 && (
          <StepAbout
            defaultValues={about}
            userName={userName}
            errors={errors as Partial<Record<keyof StepAboutData, string>>}
            onChange={setAbout}
          />
        )}
        {step === 2 && (
          <StepMusic
            defaultValues={music}
            instruments={instruments}
            genres={genres}
            errors={errors as Partial<Record<keyof StepMusicData, string>>}
            onChange={setMusic}
          />
        )}
        {step === 3 && (
          <StepCollab
            defaultValues={collab}
            errors={errors as Partial<Record<keyof StepCollabData, string>>}
            onChange={setCollab}
          />
        )}
        {step === 4 && (
          <StepMedia
            defaultValues={media}
            errors={errors as Partial<Record<keyof StepMediaData, string>>}
            onChange={setMedia}
          />
        )}

        <div className="mt-8 flex items-center justify-between gap-4">
          <Button variant="ghost" onClick={handleBack} disabled={step === 1 || isPending}>
            Nazad
          </Button>
          {step < 4 ? (
            <Button onClick={handleNext} disabled={isPending}>
              Napred
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => handleFinish(true)} disabled={isPending}>
                Preskoči sve
              </Button>
              <Button onClick={() => handleFinish(false)} disabled={isPending}>
                Završi
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
