"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BIO_MIN_CHARS } from "@/lib/onboarding";

const CURRENT_YEAR = new Date().getFullYear();

export interface StepAboutData {
  city: string;
  bio: string;
  birthYear: number | null;
  gender: string | null;
}

const GENDER_OPTIONS = [
  { value: "MALE", label: "Muški" },
  { value: "FEMALE", label: "Ženski" },
  { value: "PREFER_NOT_TO_SAY", label: "Ne želim da kažem" },
];

interface Props {
  defaultValues: Partial<StepAboutData>;
  userName: string;
  errors?: Partial<Record<keyof StepAboutData, string>>;
  onChange: (data: StepAboutData) => void;
}

export function StepAbout({ defaultValues, userName, errors, onChange }: Props) {
  const [city, setCity] = useState(defaultValues.city ?? "");
  const [bio, setBio] = useState(defaultValues.bio ?? "");
  const [birthYear, setBirthYear] = useState<number | null>(defaultValues.birthYear ?? null);
  const [gender, setGender] = useState<string | null>(defaultValues.gender ?? null);

  const update = (next: Partial<StepAboutData>) => {
    const merged: StepAboutData = { city, bio, birthYear, gender, ...next };
    setCity(merged.city);
    setBio(merged.bio);
    setBirthYear(merged.birthYear);
    setGender(merged.gender);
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

      <div className="space-y-2">
        <Label htmlFor="gender">Pol</Label>
        <p className="text-xs text-muted-foreground">
          Opciono — koristi se za pozdrav (Dobrodošao/Dobrodošla).
        </p>
        <Select
          value={gender ?? "__none__"}
          onValueChange={(v) => update({ gender: v === "__none__" ? null : v })}
        >
          <SelectTrigger id="gender">
            <SelectValue placeholder="Izaberi" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">
              <span className="text-muted-foreground">Neodređeno</span>
            </SelectItem>
            {GENDER_OPTIONS.map((g) => (
              <SelectItem key={g.value} value={g.value}>
                {g.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="birthYear">Godina rođenja</Label>
        <p className="text-xs text-muted-foreground">Opciono — pomaže u match-ovanju po uzrastu.</p>
        <Select
          value={birthYear == null ? "__none__" : String(birthYear)}
          onValueChange={(v) => update({ birthYear: v === "__none__" ? null : Number(v) })}
        >
          <SelectTrigger id="birthYear" aria-invalid={!!errors?.birthYear}>
            <SelectValue placeholder="Izaberi godinu" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value="__none__">
              <span className="text-muted-foreground">Bez godine</span>
            </SelectItem>
            {Array.from(
              { length: CURRENT_YEAR - 5 - 1920 + 1 },
              (_, i) => CURRENT_YEAR - 5 - i,
            ).map((year) => (
              <SelectItem key={year} value={String(year)}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors?.birthYear && <p className="text-sm text-destructive">{errors.birthYear}</p>}
      </div>
    </div>
  );
}
