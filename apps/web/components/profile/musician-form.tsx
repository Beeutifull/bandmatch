"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Check, X } from "lucide-react";
import { upsertMusicianProfile } from "@/actions/profile";
import { FileUpload } from "@/components/ui/file-upload";
import { AudioPlayer } from "@/components/profile/audio-player";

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
  existingMedia?: { id: string; type: string; url: string; title: string | null }[];
  userImage?: string | null;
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

type InstrumentEntry = {
  instrumentId: string;
  skillLevel: string;
  isPrimary: boolean;
};

export function MusicianForm({
  genres,
  instruments,
  existing,
  existingMedia,
  userImage,
}: MusicianFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Avatar
  const [avatarUrl, setAvatarUrl] = useState<string>("");

  // Basic info
  const [bio, setBio] = useState(existing?.bio ?? "");
  const [experienceLevel, setExperienceLevel] = useState(
    existing?.experienceLevel ?? ""
  );
  const [city, setCity] = useState(existing?.city ?? "");

  // Instruments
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

  // Genres
  const [selectedGenreIds, setSelectedGenreIds] = useState<string[]>(
    existing?.genres.map((g) => g.genreId) ?? []
  );

  // Preferences
  const [lookingFor, setLookingFor] = useState<string[]>(
    existing?.lookingFor ?? []
  );
  const [availableDays, setAvailableDays] = useState<number[]>(
    existing?.availableDays ?? []
  );
  const [influences, setInfluences] = useState(existing?.influences ?? "");
  const [equipment, setEquipment] = useState(existing?.equipment ?? "");

  // Media
  const [mediaFiles, setMediaFiles] = useState<
    Array<{ url: string; title: string; type: "AUDIO" | "VIDEO" | "IMAGE" }>
  >(
    existingMedia?.map((m) => ({
      url: m.url,
      title: m.title ?? "",
      type: m.type as "AUDIO" | "VIDEO" | "IMAGE",
    })) ?? []
  );

  // Links
  const [websiteUrl, setWebsiteUrl] = useState(existing?.websiteUrl ?? "");
  const [instagramHandle, setInstagramHandle] = useState(
    existing?.instagramHandle ?? ""
  );
  const [youtubeUrl, setYoutubeUrl] = useState(existing?.youtubeUrl ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (bio.length < 10) newErrors.bio = "Bio mora imati bar 10 karaktera";
    if (!experienceLevel) newErrors.experienceLevel = "Izaberite nivo iskustva";
    if (city.length < 2) newErrors.city = "Unesite grad";
    if (selectedInstruments.length === 0)
      newErrors.instruments = "Izaberite bar jedan instrument";
    if (selectedGenreIds.length === 0)
      newErrors.genres = "Izaberite bar jedan žanr";
    if (lookingFor.length === 0)
      newErrors.lookingFor = "Izaberite bar jednu opciju";

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      // Scroll to first error
      const firstErrorKey = Object.keys(newErrors)[0];
      const sectionMap: Record<string, string> = {
        bio: "basic",
        experienceLevel: "basic",
        city: "basic",
        instruments: "instruments",
        genres: "genres",
        lookingFor: "preferences",
      };
      const sectionId = sectionMap[firstErrorKey];
      if (sectionId) {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }
    }

    return Object.keys(newErrors).length === 0;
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
      const next = { ...prev };
      delete next.instruments;
      return next;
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
      const next = { ...prev };
      delete next.genres;
      return next;
    });
  }

  function toggleLookingFor(value: string) {
    setLookingFor((prev) =>
      prev.includes(value)
        ? prev.filter((v) => v !== value)
        : [...prev, value]
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next.lookingFor;
      return next;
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

  function removeMedia(index: number) {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSave() {
    if (!validate()) return;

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
          } else {
            // If all media removed, clear them
            const { saveMedia } = await import("@/actions/profile");
            await saveMedia([]);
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
    <div className="space-y-6">
      {/* Section 1: Profilna slika */}
      <div id="avatar" className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          📸 Profilna slika
        </h2>
        <FileUpload
          type="avatar"
          preview={avatarUrl || userImage || undefined}
          onUpload={(url) => setAvatarUrl(url)}
        />
      </div>

      {/* Section 2: Osnovne informacije */}
      <div id="basic" className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          🎤 Osnovne informacije
        </h2>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
        </div>
      </div>

      {/* Section 3: Instrumenti */}
      <div id="instruments" className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          🎸 Instrumenti
        </h2>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
            <div className="space-y-2">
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
            <div className="space-y-2">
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
      </div>

      {/* Section 4: Žanrovi */}
      <div id="genres" className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          🎵 Žanrovi
        </h2>
        <div className="space-y-4">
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
                className={`cursor-pointer px-3 py-1.5 text-sm transition-all ${
                  selectedGenreIds.includes(genre.id)
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "bg-secondary/50 text-muted-foreground hover:bg-secondary border border-border"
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
      </div>

      {/* Section 5: Preferencije */}
      <div id="preferences" className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          ⚙️ Preferencije
        </h2>
        <div className="space-y-6">
          <div className="space-y-3">
            <Label>Tražim</Label>
            {errors.lookingFor && (
              <p className="text-sm text-destructive">{errors.lookingFor}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {LOOKING_FOR_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleLookingFor(opt.value)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    lookingFor.includes(opt.value)
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/50 text-muted-foreground border border-border hover:bg-secondary"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label>Dostupni dani</Label>
            <div className="flex flex-wrap gap-2">
              {DAY_NAMES.map((day, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleDay(idx)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    availableDays.includes(idx)
                      ? "bg-accent text-accent-foreground"
                      : "bg-secondary/50 text-muted-foreground border border-border hover:bg-secondary"
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="influences">Uticaji</Label>
              <Textarea
                id="influences"
                placeholder="npr. Led Zeppelin, Smak, Riblja Čorba..."
                value={influences}
                onChange={(e) => setInfluences(e.target.value)}
                rows={2}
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
        </div>
      </div>

      {/* Section 6: Mediji */}
      <div id="media" className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          🎧 Mediji
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <h3 className="font-medium text-sm mb-2">Audio snimci</h3>
            <p className="text-xs text-muted-foreground mb-3">MP3, WAV, do 20MB</p>
            <FileUpload
              type="audio"
              onUpload={(url, fileName) => {
                setMediaFiles((prev) => [
                  ...prev,
                  { url, title: fileName, type: "AUDIO" as const },
                ]);
              }}
            />
            {mediaFiles.filter((m) => m.type === "AUDIO").length > 0 && (
              <div className="space-y-2 mt-3">
                {mediaFiles
                  .filter((m) => m.type === "AUDIO")
                  .map((m, i) => {
                    const globalIndex = mediaFiles.indexOf(m);
                    return (
                      <div
                        key={i}
                        className="flex items-center gap-2 bg-secondary/50 rounded-lg p-2"
                      >
                        <div className="flex-1">
                          <AudioPlayer src={m.url} title={m.title ?? undefined} compact />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeMedia(globalIndex)}
                          className="text-destructive hover:text-destructive/80 p-1"
                          aria-label="Ukloni"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
          <div>
            <h3 className="font-medium text-sm mb-2">Video snimci</h3>
            <p className="text-xs text-muted-foreground mb-3">MP4, WebM, do 100MB</p>
            <FileUpload
              type="video"
              onUpload={(url, fileName) => {
                setMediaFiles((prev) => [
                  ...prev,
                  { url, title: fileName, type: "VIDEO" as const },
                ]);
              }}
            />
            {mediaFiles.filter((m) => m.type === "VIDEO").length > 0 && (
              <div className="space-y-2 mt-3">
                {mediaFiles
                  .filter((m) => m.type === "VIDEO")
                  .map((m) => {
                    const globalIndex = mediaFiles.indexOf(m);
                    return (
                      <div
                        key={globalIndex}
                        className="flex items-center justify-between bg-secondary/50 rounded-lg p-2 text-sm"
                      >
                        <span className="truncate">{m.title}</span>
                        <button
                          type="button"
                          onClick={() => removeMedia(globalIndex)}
                          className="text-destructive text-xs"
                        >
                          Ukloni
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 7: Linkovi */}
      <div id="links" className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          🔗 Linkovi
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              placeholder="@korisničko_ime"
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
      </div>

      {/* Save button - sticky at bottom */}
      <div className="sticky bottom-4 z-10">
        <div className="bg-card/90 backdrop-blur-xl border border-border rounded-2xl p-4 flex items-center justify-between shadow-lg">
          <p className="text-sm text-muted-foreground hidden sm:block">
            Sve promene se čuvaju odjednom
          </p>
          <Button
            onClick={handleSave}
            disabled={isPending}
            className="bg-accent text-accent-foreground font-semibold w-full sm:w-auto"
          >
            <Check className="h-4 w-4 mr-1.5" />
            {isPending ? "Čuvanje..." : "Sačuvaj profil"}
          </Button>
        </div>
      </div>
    </div>
  );
}
