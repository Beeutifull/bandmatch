"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { upsertMusicianProfile } from "@/actions/profile";
import { FileUpload } from "@/components/ui/file-upload";

interface MusicianFormProps {
  genres: { id: string; name: string; slug: string }[];
  instruments: {
    id: string;
    name: string;
    icon: string | null;
    category: string | null;
  }[];
  existing?: {
    bio: string;
    experienceLevel: string;
    city: string;
    lookingFor: string[];
    availableDays: number[];
    influences: string | null;
    equipment: string | null;
    phone: string | null;
    websiteUrl: string | null;
    instagramHandle: string | null;
    youtubeUrl: string | null;
    instruments: {
      instrumentId: string;
      skillLevel: string;
      isPrimary: boolean;
    }[];
    genres: { genreId: string }[];
  } | null;
  defaultStep?: number;
}

const EXP_LEVELS = [
  { value: "BEGINNER", label: "Početnik" },
  { value: "INTERMEDIATE", label: "Srednji nivo" },
  { value: "ADVANCED", label: "Napredni" },
  { value: "PROFESSIONAL", label: "Profesionalac" },
] as const;

const LOOKING_FOR_OPTIONS = [
  { value: "BAND", label: "Bend" },
  { value: "JAM_SESSION", label: "Jam Session" },
  { value: "STUDIO_RECORDING", label: "Studio" },
  { value: "TEACHING", label: "Nastava" },
  { value: "GIG", label: "Svirka" },
  { value: "COLLABORATION", label: "Saradnja" },
] as const;

const DAY_NAMES = [
  "Ponedeljak",
  "Utorak",
  "Sreda",
  "Četvrtak",
  "Petak",
  "Subota",
  "Nedelja",
] as const;

const TOTAL_STEPS = 6;

type InstrumentEntry = {
  instrumentId: string;
  skillLevel: string;
  isPrimary: boolean;
};

export function MusicianForm({
  genres,
  instruments,
  existing,
  defaultStep,
}: MusicianFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [step, setStep] = useState(defaultStep ?? 1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1
  const [bio, setBio] = useState(existing?.bio ?? "");
  const [experienceLevel, setExperienceLevel] = useState(
    existing?.experienceLevel ?? ""
  );
  const [city, setCity] = useState(existing?.city ?? "");

  // Step 2
  const [selectedInstruments, setSelectedInstruments] = useState<
    InstrumentEntry[]
  >(
    existing?.instruments.map((i) => ({
      instrumentId: i.instrumentId,
      skillLevel: i.skillLevel,
      isPrimary: i.isPrimary,
    })) ?? []
  );
  const [newInstrumentId, setNewInstrumentId] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState("INTERMEDIATE");

  // Step 3
  const [selectedGenreIds, setSelectedGenreIds] = useState<string[]>(
    existing?.genres.map((g) => g.genreId) ?? []
  );

  // Step 4
  const [lookingFor, setLookingFor] = useState<string[]>(
    existing?.lookingFor ?? []
  );
  const [availableDays, setAvailableDays] = useState<number[]>(
    existing?.availableDays ?? []
  );
  const [influences, setInfluences] = useState(existing?.influences ?? "");
  const [equipment, setEquipment] = useState(existing?.equipment ?? "");

  // Step 5: Media
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [mediaFiles, setMediaFiles] = useState<Array<{url: string; title: string; type: "AUDIO" | "VIDEO" | "IMAGE"}>>([]);

  // Step 6
  const [websiteUrl, setWebsiteUrl] = useState(existing?.websiteUrl ?? "");
  const [instagramHandle, setInstagramHandle] = useState(
    existing?.instagramHandle ?? ""
  );
  const [youtubeUrl, setYoutubeUrl] = useState(existing?.youtubeUrl ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");

  function validateStep(currentStep: number): boolean {
    const newErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (bio.length < 10)
        newErrors.bio = "Bio mora imati bar 10 karaktera";
      if (!experienceLevel)
        newErrors.experienceLevel = "Izaberite nivo iskustva";
      if (city.length < 2) newErrors.city = "Unesite grad";
    }

    if (currentStep === 2 && selectedInstruments.length === 0) {
      newErrors.instruments = "Izaberite bar jedan instrument";
    }

    if (currentStep === 3 && selectedGenreIds.length === 0) {
      newErrors.genres = "Izaberite bar jedan žanr";
    }

    if (currentStep === 4 && lookingFor.length === 0) {
      newErrors.lookingFor = "Izaberite bar jednu opciju";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleNext() {
    if (validateStep(step)) {
      setStep((s) => Math.min(s + 1, TOTAL_STEPS));
    }
  }

  function handleBack() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 1));
  }

  function addInstrument() {
    if (!newInstrumentId) return;
    if (selectedInstruments.some((i) => i.instrumentId === newInstrumentId))
      return;

    setSelectedInstruments((prev) => [
      ...prev,
      {
        instrumentId: newInstrumentId,
        skillLevel: newSkillLevel,
        isPrimary: prev.length === 0,
      },
    ]);
    setNewInstrumentId("");
    setNewSkillLevel("INTERMEDIATE");
    setErrors((prev) => {
      const { instruments: _, ...rest } = prev;
      return rest;
    });
  }

  function removeInstrument(instrumentId: string) {
    setSelectedInstruments((prev) => {
      const filtered = prev.filter((i) => i.instrumentId !== instrumentId);
      if (filtered.length > 0 && !filtered.some((i) => i.isPrimary)) {
        filtered[0].isPrimary = true;
      }
      return filtered;
    });
  }

  function setPrimaryInstrument(instrumentId: string) {
    setSelectedInstruments((prev) =>
      prev.map((i) => ({
        ...i,
        isPrimary: i.instrumentId === instrumentId,
      }))
    );
  }

  function toggleGenre(genreId: string) {
    setSelectedGenreIds((prev) =>
      prev.includes(genreId)
        ? prev.filter((id) => id !== genreId)
        : [...prev, genreId]
    );
    setErrors((prev) => {
      const { genres: _, ...rest } = prev;
      return rest;
    });
  }

  function toggleLookingFor(value: string) {
    setLookingFor((prev) =>
      prev.includes(value)
        ? prev.filter((v) => v !== value)
        : [...prev, value]
    );
    setErrors((prev) => {
      const { lookingFor: _, ...rest } = prev;
      return rest;
    });
  }

  function toggleDay(day: number) {
    setAvailableDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  function getInstrumentName(id: string) {
    return instruments.find((i) => i.id === id)?.name ?? id;
  }

  function getSkillLabel(value: string) {
    return EXP_LEVELS.find((l) => l.value === value)?.label ?? value;
  }

  function handleSave() {
    if (!validateStep(step)) return;

    const data = {
      bio,
      experienceLevel,
      city,
      lookingFor,
      availableDays,
      influences: influences || undefined,
      equipment: equipment || undefined,
      phone: phone || undefined,
      websiteUrl: websiteUrl || undefined,
      instagramHandle: instagramHandle || undefined,
      youtubeUrl: youtubeUrl || undefined,
      instrumentIds: selectedInstruments.map((i) => ({
        instrumentId: i.instrumentId,
        skillLevel: i.skillLevel,
        isPrimary: i.isPrimary,
      })),
      genreIds: selectedGenreIds,
    };

    startTransition(async () => {
      try {
        const result = await upsertMusicianProfile(data);
        if (result && "error" in result) {
          toast.error(result.error);
        } else if (result && "success" in result) {
          if (avatarUrl) {
            const { updateAvatar } = await import("@/actions/profile");
            await updateAvatar(avatarUrl);
          }
          if (mediaFiles.length > 0) {
            const { saveMedia } = await import("@/actions/profile");
            await saveMedia(mediaFiles);
          }
          toast.success("Profil je uspešno sačuvan!");
          router.push(`/profil/${result.profileId}`);
        }
      } catch (error: unknown) {
        console.error("Save error:", error);
        toast.error("Greška pri čuvanju profila");
      }
    });
  }

  return (
    <Card className="border-primary/10">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>
            Korak {step} od {TOTAL_STEPS}
          </span>
          <span className="text-sm font-normal text-muted-foreground">
            {step === 1 && "🎤 Osnovne informacije"}
            {step === 2 && "🎸 Instrumenti"}
            {step === 3 && "🎵 Žanrovi"}
            {step === 4 && "⚙️ Preferencije"}
            {step === 5 && "📸 Mediji"}
            {step === 6 && "🔗 Linkovi"}
          </span>
        </CardTitle>
        {/* Progress bar */}
        <div className="h-1.5 w-full rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Step 1: Basic Info */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                placeholder="Ukratko opišite sebe kao muzičara..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
              />
              {errors.bio && (
                <p className="text-sm text-destructive">{errors.bio}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="experienceLevel">Nivo iskustva</Label>
              <Select
                value={experienceLevel}
                onValueChange={setExperienceLevel}
              >
                <SelectTrigger id="experienceLevel">
                  <SelectValue placeholder="Izaberite nivo" />
                </SelectTrigger>
                <SelectContent>
                  {EXP_LEVELS.map((level) => (
                    <SelectItem key={level.value} value={level.value}>
                      {level.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.experienceLevel && (
                <p className="text-sm text-destructive">
                  {errors.experienceLevel}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">Grad</Label>
              <Input
                id="city"
                placeholder="npr. Beograd"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              {errors.city && (
                <p className="text-sm text-destructive">{errors.city}</p>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Instruments */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-2">
                <Label>Instrument</Label>
                <Select
                  value={newInstrumentId}
                  onValueChange={setNewInstrumentId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Izaberite instrument" />
                  </SelectTrigger>
                  <SelectContent>
                    {instruments
                      .filter(
                        (inst) =>
                          !selectedInstruments.some(
                            (s) => s.instrumentId === inst.id
                          )
                      )
                      .map((inst) => (
                        <SelectItem key={inst.id} value={inst.id}>
                          {inst.icon ? `${inst.icon} ` : ""}
                          {inst.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 space-y-2">
                <Label>Nivo</Label>
                <Select value={newSkillLevel} onValueChange={setNewSkillLevel}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXP_LEVELS.map((level) => (
                      <SelectItem key={level.value} value={level.value}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                onClick={addInstrument}
                disabled={!newInstrumentId}
              >
                Dodaj
              </Button>
            </div>

            {errors.instruments && (
              <p className="text-sm text-destructive">{errors.instruments}</p>
            )}

            {selectedInstruments.length > 0 && (
              <div className="space-y-2">
                <Label>Dodati instrumenti</Label>
                <div className="flex flex-wrap gap-2">
                  {selectedInstruments.map((inst) => (
                    <Badge
                      key={inst.instrumentId}
                      variant={inst.isPrimary ? "default" : "secondary"}
                      className="cursor-pointer gap-2 py-1.5 text-sm"
                    >
                      <span
                        onClick={() => setPrimaryInstrument(inst.instrumentId)}
                        title="Kliknite da označite kao primarni"
                      >
                        {getInstrumentName(inst.instrumentId)} (
                        {getSkillLabel(inst.skillLevel)})
                        {inst.isPrimary && " *"}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeInstrument(inst.instrumentId)}
                        className="ml-1 hover:text-destructive"
                        aria-label={`Ukloni ${getInstrumentName(inst.instrumentId)}`}
                      >
                        &times;
                      </button>
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Kliknite na instrument da ga označite kao primarni. * =
                  primarni
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Genres */}
        {step === 3 && (
          <div className="space-y-4">
            <Label>Izaberite žanrove</Label>
            {errors.genres && (
              <p className="text-sm text-destructive">{errors.genres}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {genres.map((genre) => (
                <Badge
                  key={genre.id}
                  variant={
                    selectedGenreIds.includes(genre.id)
                      ? "default"
                      : "secondary"
                  }
                  className={`cursor-pointer px-3 py-1.5 text-sm transition-colors ${
                    selectedGenreIds.includes(genre.id)
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground"
                  }`}
                  onClick={() => toggleGenre(genre.id)}
                >
                  {genre.name}
                </Badge>
              ))}
            </div>
            {selectedGenreIds.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Izabrano: {selectedGenreIds.length}
              </p>
            )}
          </div>
        )}

        {/* Step 4: Preferences */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="space-y-3">
              <Label>Tražim</Label>
              {errors.lookingFor && (
                <p className="text-sm text-destructive">{errors.lookingFor}</p>
              )}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {LOOKING_FOR_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Checkbox
                      checked={lookingFor.includes(opt.value)}
                      onCheckedChange={() => toggleLookingFor(opt.value)}
                    />
                    <span className="text-sm">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <Label>Dostupni dani</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {DAY_NAMES.map((day, idx) => (
                  <label
                    key={idx}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Checkbox
                      checked={availableDays.includes(idx)}
                      onCheckedChange={() => toggleDay(idx)}
                    />
                    <span className="text-sm">{day}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="influences">Uticaji / omiljeni izvođači</Label>
              <Textarea
                id="influences"
                placeholder="npr. Led Zeppelin, Smak, Riblja Čorba..."
                value={influences}
                onChange={(e) => setInfluences(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="equipment">Oprema</Label>
              <Input
                id="equipment"
                placeholder="npr. Fender Stratocaster, Marshall JCM800"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Step 5: Media */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium mb-2">Profilna slika</h3>
              <FileUpload
                type="avatar"
                preview={avatarUrl}
                onUpload={(url) => setAvatarUrl(url)}
              />
            </div>
            <div>
              <h3 className="font-medium mb-2">Audio snimci</h3>
              <p className="text-xs text-muted-foreground mb-3">Dodaj demo snimke, pesme, ili snimke sa proba (MP3, WAV, do 20MB)</p>
              <FileUpload
                type="audio"
                onUpload={(url, fileName) => {
                  setMediaFiles(prev => [...prev, { url, title: fileName, type: "AUDIO" as const }]);
                }}
              />
              {mediaFiles.filter(m => m.type === "AUDIO").length > 0 && (
                <div className="mt-3 space-y-2">
                  {mediaFiles.filter(m => m.type === "AUDIO").map((m, i) => (
                    <div key={i} className="flex items-center justify-between bg-secondary/50 rounded-lg p-2 text-sm">
                      <span className="truncate">{m.title}</span>
                      <button type="button" onClick={() => setMediaFiles(prev => prev.filter((_, idx) => idx !== i))} className="text-destructive text-xs">Ukloni</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <h3 className="font-medium mb-2">Video snimci</h3>
              <p className="text-xs text-muted-foreground mb-3">Dodaj video sa nastupa ili proba (MP4, WebM, do 100MB)</p>
              <FileUpload
                type="video"
                onUpload={(url, fileName) => {
                  setMediaFiles(prev => [...prev, { url, title: fileName, type: "VIDEO" as const }]);
                }}
              />
            </div>
          </div>
        )}

        {/* Step 6: Links */}
        {step === 6 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Telefon</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+381 6x xxx xxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="websiteUrl">Web sajt</Label>
              <Input
                id="websiteUrl"
                type="url"
                placeholder="https://..."
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="instagramHandle">Instagram</Label>
              <Input
                id="instagramHandle"
                placeholder="@korisnicko_ime"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="youtubeUrl">YouTube</Label>
              <Input
                id="youtubeUrl"
                type="url"
                placeholder="https://youtube.com/..."
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            disabled={step === 1}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Nazad
          </Button>
          {step < TOTAL_STEPS ? (
            <Button type="button" className="bg-primary" onClick={handleNext}>
              Dalje <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button
              type="button"
              className="bg-accent text-accent-foreground font-bold"
              onClick={handleSave}
              disabled={isPending}
            >
              <Check className="h-4 w-4 mr-1" /> {isPending ? "Čuvanje..." : "Sačuvaj profil"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
