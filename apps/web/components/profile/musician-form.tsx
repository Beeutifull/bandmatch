"use client";

import { Camera, Check, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateAvatar, upsertMusicianProfile } from "@/actions/profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EquipmentEditor } from "@/components/profile/equipment-editor";
import { parseEquipment, serializeEquipment } from "@/lib/equipment";
import { ImageCropDialog } from "@/components/ui/image-crop-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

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
    tiktokHandle: string | null;
    phonePublic: boolean;
    websitePublic: boolean;
    instagramPublic: boolean;
    youtubePublic: boolean;
    tiktokPublic: boolean;
    instruments: {
      instrumentId: string;
      skillLevel: string;
      isPrimary: boolean;
    }[];
    genres: { genreId: string }[];
    musicEducation: string | null;
    commitment: string | null;
    travelRadius: string | null;
  } | null;
  user: {
    name: string;
    image: string | null;
    birthYear: number | null;
    gender: string | null;
  };
  afterBasicInfo?: React.ReactNode;
}

const CURRENT_YEAR = new Date().getFullYear();

const EXP_LEVELS = [
  { value: "BEGINNER", label: "Početnik" },
  { value: "INTERMEDIATE", label: "Srednji nivo" },
  { value: "ADVANCED", label: "Napredni" },
  { value: "PROFESSIONAL", label: "Profesionalac" },
] as const;

const GENDERS = [
  { value: "MALE", label: "Muški" },
  { value: "FEMALE", label: "Ženski" },
  { value: "OTHER", label: "Drugo" },
  { value: "PREFER_NOT_TO_SAY", label: "Radije neću reći" },
] as const;

const MUSIC_EDUCATIONS = [
  { value: "SELF_TAUGHT", label: "Samouk" },
  { value: "MUSIC_SCHOOL", label: "Muzička škola" },
  { value: "UNIVERSITY", label: "Fakultet" },
  { value: "CONSERVATORY", label: "Konzervatorijum" },
  { value: "PRIVATE_LESSONS", label: "Privatni časovi" },
] as const;

const COMMITMENTS = [
  { value: "HOBBY", label: "Hobi" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "PROFESSIONAL", label: "Profesionalac" },
] as const;

const TRAVEL_RADII = [
  { value: "CITY_ONLY", label: "Samo grad" },
  { value: "REGIONAL", label: "±50 km" },
  { value: "COUNTRY", label: "Cela zemlja" },
  { value: "INTERNATIONAL", label: "Region / inostranstvo" },
] as const;

const LOOKING_FOR_OPTIONS = [
  { value: "BAND", label: "Bend" },
  { value: "JAM_SESSION", label: "Jam Session" },
  { value: "STUDIO_RECORDING", label: "Studio" },
  { value: "TEACHING", label: "Nastava" },
  { value: "GIG", label: "Svirka" },
  { value: "COLLABORATION", label: "Saradnja" },
] as const;

// Vrednost dana je kao u JavaScript-u (0 = nedelja), isto kao u onboardingu i
// na profilu. Redosled prikaza je od ponedeljka.
const DAYS = [
  { value: 1, label: "Ponedeljak" },
  { value: 2, label: "Utorak" },
  { value: 3, label: "Sreda" },
  { value: 4, label: "Četvrtak" },
  { value: 5, label: "Petak" },
  { value: 6, label: "Subota" },
  { value: 0, label: "Nedelja" },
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
  user,
  afterBasicInfo,
}: MusicianFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Avatar (auto-saves on upload)
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.image ?? null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarCropFile, setAvatarCropFile] = useState<File | null>(null);

  async function uploadAvatar(file: File) {
    setAvatarUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", "avatar");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Greška pri uploadu");
        return;
      }
      await updateAvatar(data.url);
      setAvatarUrl(data.url);
      toast.success("Profilna slika sačuvana");
      router.refresh();
    } catch {
      toast.error("Greška pri uploadu");
    } finally {
      setAvatarUploading(false);
    }
  }

  // Basic info
  const [name, setName] = useState(user.name);
  const [birthYear, setBirthYear] = useState<string>(
    user.birthYear != null ? String(user.birthYear) : "",
  );
  const [bio, setBio] = useState(existing?.bio ?? "");
  const [experienceLevel, setExperienceLevel] = useState(existing?.experienceLevel ?? "");
  const [city, setCity] = useState(existing?.city ?? "");
  const [gender, setGender] = useState(user.gender ?? "");
  const [musicEducation, setMusicEducation] = useState(existing?.musicEducation ?? "");
  const [commitment, setCommitment] = useState(existing?.commitment ?? "");
  const [travelRadius, setTravelRadius] = useState(existing?.travelRadius ?? "");

  // Instruments
  const [selectedInstruments, setSelectedInstruments] = useState<InstrumentEntry[]>(
    existing?.instruments.map((i) => ({
      instrumentId: i.instrumentId,
      skillLevel: i.skillLevel,
      isPrimary: i.isPrimary,
    })) ?? [],
  );
  const [newInstrumentId, setNewInstrumentId] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState("INTERMEDIATE");

  // Genres
  const [selectedGenreIds, setSelectedGenreIds] = useState<string[]>(
    existing?.genres.map((g) => g.genreId) ?? [],
  );

  // Preferences
  const [lookingFor, setLookingFor] = useState<string[]>(existing?.lookingFor ?? []);
  const [availableDays, setAvailableDays] = useState<number[]>(existing?.availableDays ?? []);
  const [influences, setInfluences] = useState(existing?.influences ?? "");
  const [equipmentItems, setEquipmentItems] = useState(() =>
    parseEquipment(existing?.equipment),
  );

  // Links
  const [websiteUrl, setWebsiteUrl] = useState(existing?.websiteUrl ?? "");
  const [instagramHandle, setInstagramHandle] = useState(existing?.instagramHandle ?? "");
  const [youtubeUrl, setYoutubeUrl] = useState(existing?.youtubeUrl ?? "");
  const [tiktokHandle, setTiktokHandle] = useState(existing?.tiktokHandle ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");
  // Per-kontakt vidljivost
  const [phonePublic, setPhonePublic] = useState(existing?.phonePublic ?? false);
  const [websitePublic, setWebsitePublic] = useState(existing?.websitePublic ?? true);
  const [instagramPublic, setInstagramPublic] = useState(existing?.instagramPublic ?? true);
  const [youtubePublic, setYoutubePublic] = useState(existing?.youtubePublic ?? true);
  const [tiktokPublic, setTiktokPublic] = useState(existing?.tiktokPublic ?? true);

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (bio.length < 10) newErrors.bio = "Bio mora imati bar 10 karaktera";
    if (!experienceLevel) newErrors.experienceLevel = "Izaberite nivo iskustva";
    if (city.length < 2) newErrors.city = "Unesite grad";
    if (selectedInstruments.length === 0) newErrors.instruments = "Izaberite bar jedan instrument";
    if (selectedGenreIds.length === 0) newErrors.genres = "Izaberite bar jedan žanr";
    if (lookingFor.length === 0) newErrors.lookingFor = "Izaberite bar jednu opciju";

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
    if (selectedInstruments.some((i) => i.instrumentId === newInstrumentId)) return;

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
      })),
    );
  }

  function toggleGenre(genreId: string) {
    setSelectedGenreIds((prev) =>
      prev.includes(genreId) ? prev.filter((id) => id !== genreId) : [...prev, genreId],
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next.genres;
      return next;
    });
  }

  function toggleLookingFor(value: string) {
    setLookingFor((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next.lookingFor;
      return next;
    });
  }

  function toggleDay(day: number) {
    setAvailableDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  }

  function getInstrumentName(id: string) {
    return instruments.find((i) => i.id === id)?.name ?? id;
  }

  function getSkillLabel(value: string) {
    return EXP_LEVELS.find((l) => l.value === value)?.label ?? value;
  }

  function handleSave() {
    if (!validate()) return;

    const parsedBirthYear = birthYear.trim() === "" ? null : Number.parseInt(birthYear, 10);

    const data = {
      name: name.trim(),
      birthYear: parsedBirthYear,
      gender: gender || null,
      musicEducation: musicEducation || null,
      commitment: commitment || null,
      travelRadius: travelRadius || null,
      bio,
      experienceLevel,
      city,
      lookingFor,
      availableDays,
      influences: influences.trim() || null,
      equipment: serializeEquipment(equipmentItems) ?? null,
      phone: phone.trim() || null,
      websiteUrl: websiteUrl.trim() || null,
      instagramHandle: instagramHandle.trim() || null,
      youtubeUrl: youtubeUrl.trim() || null,
      tiktokHandle: tiktokHandle.trim() || null,
      phonePublic,
      websitePublic,
      instagramPublic,
      youtubePublic,
      tiktokPublic,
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
          toast.success("Profil je uspešno sačuvan!");
          router.push(`/profil/${result.profileId}`);
        }
      } catch (_error: unknown) {
        toast.error("Greška pri čuvanju profila. Pokušaj ponovo.");
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Section 2: Osnovne informacije */}
      <div id="basic" className="bg-card border border-border rounded-2xl p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold">Osnovne informacije</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Slika, ime, grad i osnovni podaci o tebi.
          </p>
        </div>

        <input
          ref={avatarInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
              toast.error("Izaberi sliku u formatu JPG, PNG ili WebP.");
            } else if (file) {
              setAvatarCropFile(file);
            }
            e.target.value = "";
          }}
        />

        <ImageCropDialog
          open={!!avatarCropFile}
          onOpenChange={(v) => {
            if (!v) setAvatarCropFile(null);
          }}
          file={avatarCropFile}
          aspect={1}
          cropShape="round"
          title="Kadriraj profilnu sliku"
          description="Prevuci i zumiraj — prikazuje se kao krug."
          outputWidth={512}
          outputHeight={512}
          onCropped={(f) => {
            setAvatarCropFile(null);
            uploadAvatar(f);
          }}
        />

        <div className="flex flex-col sm:flex-row gap-6">
          {/* Avatar */}
          <div className="flex flex-col items-center sm:items-start gap-2 shrink-0">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarUploading}
              aria-label="Promeni profilnu sliku"
              className="group relative h-32 w-32 rounded-full overflow-hidden border-2 border-border cursor-pointer disabled:opacity-50 bg-muted"
            >
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="Profilna slika" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <Camera className="h-8 w-8" />
                </div>
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
                {avatarUploading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-white" />
                ) : (
                  <>
                    <Camera className="h-6 w-6 text-white" />
                    <span className="text-xs font-medium text-white">Promeni</span>
                  </>
                )}
              </div>
            </button>
            <p className="text-xs text-muted-foreground">Klikni za promenu</p>
          </div>

          {/* Ime iznad Godine rođenja */}
          <div className="flex-1 space-y-3">
            <div className="space-y-2">
              <Label htmlFor="name">Ime</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tvoje ime"
              />
              {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="birthYear">Godina rođenja</Label>
              <Select
                value={birthYear || "__none__"}
                onValueChange={(v) => setBirthYear(v === "__none__" ? "" : v)}
              >
                <SelectTrigger id="birthYear" className="w-full">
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
              {errors.birthYear && (
                <p className="text-sm text-destructive">{errors.birthYear}</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6 mt-8">
          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              placeholder="Ukratko opišite sebe kao muzičara..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
            />
            {errors.bio && <p className="text-sm text-destructive">{errors.bio}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="experienceLevel">Nivo iskustva</Label>
              <Select value={experienceLevel} onValueChange={setExperienceLevel}>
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
                <p className="text-sm text-destructive">{errors.experienceLevel}</p>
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
              {errors.city && <p className="text-sm text-destructive">{errors.city}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="gender">Pol</Label>
              <Select
                value={gender || "__none__"}
                onValueChange={(v) => setGender(v === "__none__" ? "" : v)}
              >
                <SelectTrigger id="gender">
                  <SelectValue placeholder="Opciono" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    <span className="text-muted-foreground">Bez odgovora</span>
                  </SelectItem>
                  {GENDERS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="commitment">Status muzičara</Label>
              <Select
                value={commitment || "__none__"}
                onValueChange={(v) => setCommitment(v === "__none__" ? "" : v)}
              >
                <SelectTrigger id="commitment">
                  <SelectValue placeholder="Opciono" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    <span className="text-muted-foreground">Bez odgovora</span>
                  </SelectItem>
                  {COMMITMENTS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="musicEducation">Muzičko obrazovanje</Label>
              <Select
                value={musicEducation || "__none__"}
                onValueChange={(v) => setMusicEducation(v === "__none__" ? "" : v)}
              >
                <SelectTrigger id="musicEducation">
                  <SelectValue placeholder="Opciono" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    <span className="text-muted-foreground">Bez odgovora</span>
                  </SelectItem>
                  {MUSIC_EDUCATIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="travelRadius">Spremnost na putovanje</Label>
              <Select
                value={travelRadius || "__none__"}
                onValueChange={(v) => setTravelRadius(v === "__none__" ? "" : v)}
              >
                <SelectTrigger id="travelRadius">
                  <SelectValue placeholder="Opciono" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">
                    <span className="text-muted-foreground">Bez odgovora</span>
                  </SelectItem>
                  {TRAVEL_RADII.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {afterBasicInfo && <div key="after-basic-info">{afterBasicInfo}</div>}

      {/* Section 3: Instrumenti */}
      <div id="instruments" className="bg-card border border-border rounded-2xl p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold">Instrumenti</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Šta sviraš i na kom nivou. Primarni instrument se prikazuje u pretrazi.
          </p>
        </div>
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
            <div className="space-y-2">
              <Label>Instrument</Label>
              <Select value={newInstrumentId} onValueChange={setNewInstrumentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Izaberite instrument" />
                </SelectTrigger>
                <SelectContent>
                  {instruments
                    .filter((inst) => !selectedInstruments.some((s) => s.instrumentId === inst.id))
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
            <Button type="button" onClick={addInstrument} disabled={!newInstrumentId}>
              Dodaj
            </Button>
          </div>

          {errors.instruments && <p className="text-sm text-destructive">{errors.instruments}</p>}

          {selectedInstruments.length > 0 && (
            <div className="space-y-3">
              <Label>Dodati instrumenti</Label>
              <div className="flex flex-wrap gap-3">
                {selectedInstruments.map((inst) => (
                  <Badge
                    key={inst.instrumentId}
                    variant={inst.isPrimary ? "default" : "secondary"}
                    className="cursor-pointer gap-2 px-3 py-2 text-sm"
                  >
                    <span
                      onClick={() => setPrimaryInstrument(inst.instrumentId)}
                      title="Kliknite da označite kao primarni"
                    >
                      {getInstrumentName(inst.instrumentId)} ({getSkillLabel(inst.skillLevel)})
                      {inst.isPrimary && " *"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeInstrument(inst.instrumentId)}
                      className="ml-1 hover:text-destructive cursor-pointer"
                      aria-label={`Ukloni ${getInstrumentName(inst.instrumentId)}`}
                    >
                      &times;
                    </button>
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Kliknite na instrument da ga označite kao primarni. * = primarni
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Section 4: Žanrovi */}
      <div id="genres" className="bg-card border border-border rounded-2xl p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold">Žanrovi</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Žanrovi koje voliš i sviraš — izaberi bar jedan.
          </p>
        </div>
        <div className="space-y-6">
          {errors.genres && <p className="text-sm text-destructive">{errors.genres}</p>}
          <div className="flex flex-wrap gap-2">
            {genres.map((genre) => (
              <Badge
                key={genre.id}
                variant={selectedGenreIds.includes(genre.id) ? "default" : "secondary"}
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
            <p className="text-sm text-muted-foreground">Izabrano: {selectedGenreIds.length}</p>
          )}
        </div>
      </div>

      {/* Section 5: Preferencije */}
      <div id="preferences" className="bg-card border border-border rounded-2xl p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold">Preferencije</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Šta tražiš, kada si dostupan, uticaji i oprema.
          </p>
        </div>
        <div className="space-y-6">
          <div className="space-y-3">
            <Label>Tražim</Label>
            {errors.lookingFor && <p className="text-sm text-destructive">{errors.lookingFor}</p>}
            <div className="flex flex-wrap gap-2">
              {LOOKING_FOR_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleLookingFor(opt.value)}
                  className={`cursor-pointer px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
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
              {DAYS.map((day) => (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleDay(day.value)}
                  className={`cursor-pointer px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                    availableDays.includes(day.value)
                      ? "bg-accent text-accent-foreground"
                      : "bg-secondary/50 text-muted-foreground border border-border hover:bg-secondary"
                  }`}
                >
                  {day.label}
                </button>
              ))}
            </div>
          </div>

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
            <Label>Oprema</Label>
            <p className="text-xs text-muted-foreground">
              Izaberi kategoriju, unesi brand/model i klikni Dodaj.
            </p>
            <EquipmentEditor items={equipmentItems} onChange={setEquipmentItems} />
          </div>
        </div>
      </div>

      {/* Section 7: Linkovi */}
      <div id="links" className="bg-card border border-border rounded-2xl p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold">Linkovi i kontakt</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Prekidačem biraš šta je vidljivo drugim izvođačima na tvom profilu.
          </p>
        </div>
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
            <VisibilitySwitch
              id="phone-public"
              checked={phonePublic}
              onCheckedChange={setPhonePublic}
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
            <VisibilitySwitch
              id="instagram-public"
              checked={instagramPublic}
              onCheckedChange={setInstagramPublic}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tiktokHandle">TikTok</Label>
            <Input
              id="tiktokHandle"
              placeholder="@korisničko_ime"
              value={tiktokHandle}
              onChange={(e) => setTiktokHandle(e.target.value)}
            />
            <VisibilitySwitch
              id="tiktok-public"
              checked={tiktokPublic}
              onCheckedChange={setTiktokPublic}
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
            <VisibilitySwitch
              id="youtube-public"
              checked={youtubePublic}
              onCheckedChange={setYoutubePublic}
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
            <VisibilitySwitch
              id="website-public"
              checked={websitePublic}
              onCheckedChange={setWebsitePublic}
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

function VisibilitySwitch({
  id,
  checked,
  onCheckedChange,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none"
    >
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
      Vidljivo drugim izvođačima
    </label>
  );
}
