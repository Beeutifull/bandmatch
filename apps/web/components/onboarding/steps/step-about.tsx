"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BIO_MIN_CHARS } from "@/lib/onboarding";

export interface StepAboutData {
  city: string;
  bio: string;
}

interface Props {
  defaultValues: Partial<StepAboutData>;
  userName: string;
  errors?: Partial<Record<keyof StepAboutData, string>>;
  onChange: (data: StepAboutData) => void;
}

export function StepAbout({ defaultValues, userName, errors, onChange }: Props) {
  const [city, setCity] = useState(defaultValues.city ?? "");
  const [bio, setBio] = useState(defaultValues.bio ?? "");

  const update = (next: Partial<StepAboutData>) => {
    const merged = { city, bio, ...next };
    setCity(merged.city);
    setBio(merged.bio);
    onChange(merged);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">O tebi</h2>
        <p className="text-muted-foreground">
          Osnovni podaci da te drugi muzičari mogu pronaći.
        </p>
      </div>

      <div className="space-y-2">
        <Label>Ime</Label>
        <Input value={userName} readOnly className="bg-muted" />
        <p className="text-xs text-muted-foreground">
          Ime iz registracije. Možeš promeniti u podešavanjima kasnije.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="city">
          Grad <span className="text-destructive">*</span>
        </Label>
        <Input
          id="city"
          value={city}
          onChange={(e) => update({ city: e.target.value })}
          placeholder="npr. Beograd"
          aria-invalid={!!errors?.city}
        />
        {errors?.city && <p className="text-sm text-destructive">{errors.city}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="bio">
          Kratak bio <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="bio"
          value={bio}
          onChange={(e) => update({ bio: e.target.value })}
          rows={5}
          placeholder="Reci nešto o sebi: muzika koju voliš, iskustvo, šta tražiš..."
          aria-invalid={!!errors?.bio}
        />
        <p className={`text-xs ${bio.length < BIO_MIN_CHARS ? "text-muted-foreground" : "text-green-600"}`}>
          {bio.length}/{BIO_MIN_CHARS} karaktera minimum
        </p>
        {errors?.bio && <p className="text-sm text-destructive">{errors.bio}</p>}
      </div>
    </div>
  );
}
