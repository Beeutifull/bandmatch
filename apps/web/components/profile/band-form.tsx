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
import { upsertBandProfile } from "@/actions/profile";

interface BandFormProps {
  genres: { id: string; name: string; slug: string }[];
  instruments: {
    id: string;
    name: string;
    icon: string | null;
    category: string | null;
  }[];
  existing?: {
    name: string;
    bio: string;
    city: string;
    foundedYear: number | null;
    membersCount: number;
    rehearsalFreq: string | null;
    hasGigs: boolean;
    repertoireDesc: string | null;
    phone: string | null;
    websiteUrl: string | null;
    instagramHandle: string | null;
    youtubeUrl: string | null;
    genres: { genreId: string }[];
    instrumentNeeds: {
      instrumentId: string;
      description: string | null;
      urgency: string;
    }[];
  } | null;
}

const URGENCY_LEVELS = [
  { value: "LOW", label: "Niska" },
  { value: "NORMAL", label: "Normalna" },
  { value: "HIGH", label: "Visoka" },
] as const;

const TOTAL_STEPS = 6;

type InstrumentNeedEntry = {
  instrumentId: string;
  description: string;
  urgency: string;
};

export function BandForm({ genres, instruments, existing }: BandFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1
  const [name, setName] = useState(existing?.name ?? "");
  const [bio, setBio] = useState(existing?.bio ?? "");
  const [city, setCity] = useState(existing?.city ?? "");
  const [foundedYear, setFoundedYear] = useState<string>(
    existing?.foundedYear?.toString() ?? ""
  );
  const [membersCount, setMembersCount] = useState<string>(
    existing?.membersCount?.toString() ?? "1"
  );

  // Step 2
  const [selectedGenreIds, setSelectedGenreIds] = useState<string[]>(
    existing?.genres.map((g) => g.genreId) ?? []
  );

  // Step 3
  const [instrumentNeeds, setInstrumentNeeds] = useState<
    InstrumentNeedEntry[]
  >(
    existing?.instrumentNeeds.map((n) => ({
      instrumentId: n.instrumentId,
      description: n.description ?? "",
      urgency: n.urgency,
    })) ?? []
  );
  const [newNeedInstrumentId, setNewNeedInstrumentId] = useState("");
  const [newNeedUrgency, setNewNeedUrgency] = useState("NORMAL");
  const [newNeedDescription, setNewNeedDescription] = useState("");

  // Step 4
  const [rehearsalFreq, setRehearsalFreq] = useState(
    existing?.rehearsalFreq ?? ""
  );
  const [hasGigs, setHasGigs] = useState(existing?.hasGigs ?? false);
  const [repertoireDesc, setRepertoireDesc] = useState(
    existing?.repertoireDesc ?? ""
  );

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
      if (name.length < 2)
        newErrors.name = "Ime benda mora imati bar 2 karaktera";
      if (bio.length < 10)
        newErrors.bio = "Bio mora imati bar 10 karaktera";
      if (city.length < 2) newErrors.city = "Unesite grad";
      if (membersCount && (Number(membersCount) < 1 || Number(membersCount) > 50))
        newErrors.membersCount = "Broj članova mora biti između 1 i 50";
      if (foundedYear) {
        const year = Number(foundedYear);
        if (year < 1950 || year > new Date().getFullYear())
          newErrors.foundedYear = `Godina mora biti između 1950 i ${new Date().getFullYear()}`;
      }
    }

    if (currentStep === 2 && selectedGenreIds.length === 0) {
      newErrors.genres = "Izaberite bar jedan žanr";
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

  function addInstrumentNeed() {
    if (!newNeedInstrumentId) return;
    if (instrumentNeeds.some((n) => n.instrumentId === newNeedInstrumentId))
      return;

    setInstrumentNeeds((prev) => [
      ...prev,
      {
        instrumentId: newNeedInstrumentId,
        description: newNeedDescription,
        urgency: newNeedUrgency,
      },
    ]);
    setNewNeedInstrumentId("");
    setNewNeedUrgency("NORMAL");
    setNewNeedDescription("");
  }

  function removeInstrumentNeed(instrumentId: string) {
    setInstrumentNeeds((prev) =>
      prev.filter((n) => n.instrumentId !== instrumentId)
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

  function getInstrumentName(id: string) {
    return instruments.find((i) => i.id === id)?.name ?? id;
  }

  function getUrgencyLabel(value: string) {
    return URGENCY_LEVELS.find((l) => l.value === value)?.label ?? value;
  }

  function handleSave() {
    if (!validateStep(step)) return;

    const data = {
      name,
      bio,
      city,
      foundedYear: foundedYear ? Number(foundedYear) : undefined,
      membersCount: Number(membersCount) || 1,
      rehearsalFreq: rehearsalFreq || undefined,
      hasGigs,
      repertoireDesc: repertoireDesc || undefined,
      phone: phone || undefined,
      websiteUrl: websiteUrl || undefined,
      instagramHandle: instagramHandle || undefined,
      youtubeUrl: youtubeUrl || undefined,
      genreIds: selectedGenreIds,
      instrumentNeeds: instrumentNeeds.map((n) => ({
        instrumentId: n.instrumentId,
        description: n.description || undefined,
        urgency: n.urgency,
      })),
    };

    startTransition(async () => {
      try {
        await upsertBandProfile(data);
        toast.success("Profil je uspešno sačuvan!");
        router.push("/profil");
      } catch (error) {
        if (error instanceof Error) {
          toast.error(error.message);
        } else {
          toast.error("Greška pri čuvanju profila");
        }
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
            {step === 2 && "🎵 Žanrovi"}
            {step === 3 && "🔍 Tražimo"}
            {step === 4 && "⚙️ Detalji"}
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
              <Label htmlFor="name">Ime benda</Label>
              <Input
                id="name"
                placeholder="npr. Električni Orgazam"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                placeholder="Ukratko opišite vaš bend..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
              />
              {errors.bio && (
                <p className="text-sm text-destructive">{errors.bio}</p>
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="foundedYear">Godina osnivanja</Label>
                <Input
                  id="foundedYear"
                  type="number"
                  placeholder="npr. 2020"
                  value={foundedYear}
                  onChange={(e) => setFoundedYear(e.target.value)}
                />
                {errors.foundedYear && (
                  <p className="text-sm text-destructive">
                    {errors.foundedYear}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="membersCount">Broj članova</Label>
                <Input
                  id="membersCount"
                  type="number"
                  min={1}
                  max={50}
                  value={membersCount}
                  onChange={(e) => setMembersCount(e.target.value)}
                />
                {errors.membersCount && (
                  <p className="text-sm text-destructive">
                    {errors.membersCount}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Genres */}
        {step === 2 && (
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

        {/* Step 3: Instrument Needs */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-2">
                <Label>Instrument</Label>
                <Select
                  value={newNeedInstrumentId}
                  onValueChange={setNewNeedInstrumentId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Izaberite instrument" />
                  </SelectTrigger>
                  <SelectContent>
                    {instruments
                      .filter(
                        (inst) =>
                          !instrumentNeeds.some(
                            (n) => n.instrumentId === inst.id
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
                <Label>Hitnost</Label>
                <Select value={newNeedUrgency} onValueChange={setNewNeedUrgency}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {URGENCY_LEVELS.map((level) => (
                      <SelectItem key={level.value} value={level.value}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                onClick={addInstrumentNeed}
                disabled={!newNeedInstrumentId}
              >
                Dodaj
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="needDescription">Opis (opciono)</Label>
              <Input
                id="needDescription"
                placeholder="npr. Iskusan gitarista za svirke"
                value={newNeedDescription}
                onChange={(e) => setNewNeedDescription(e.target.value)}
              />
            </div>

            {instrumentNeeds.length > 0 && (
              <div className="space-y-2">
                <Label>Traženi instrumenti</Label>
                <div className="flex flex-wrap gap-2">
                  {instrumentNeeds.map((need) => (
                    <Badge
                      key={need.instrumentId}
                      variant={
                        need.urgency === "HIGH" ? "default" : "secondary"
                      }
                      className="gap-2 py-1.5 text-sm"
                    >
                      <span>
                        {getInstrumentName(need.instrumentId)} (
                        {getUrgencyLabel(need.urgency)})
                        {need.description && ` - ${need.description}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          removeInstrumentNeed(need.instrumentId)
                        }
                        className="ml-1 hover:text-destructive"
                        aria-label={`Ukloni ${getInstrumentName(need.instrumentId)}`}
                      >
                        &times;
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Details */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="rehearsalFreq">Učestalost proba</Label>
              <Input
                id="rehearsalFreq"
                placeholder="npr. 2 puta nedeljno"
                value={rehearsalFreq}
                onChange={(e) => setRehearsalFreq(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="hasGigs"
                checked={hasGigs}
                onCheckedChange={(checked) =>
                  setHasGigs(checked === true)
                }
              />
              <Label htmlFor="hasGigs" className="cursor-pointer">
                Imamo svirke / nastupe
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="repertoireDesc">Opis repertoara</Label>
              <Textarea
                id="repertoireDesc"
                placeholder="Opišite repertoar vašeg benda..."
                value={repertoireDesc}
                onChange={(e) => setRepertoireDesc(e.target.value)}
                rows={4}
              />
            </div>
          </div>
        )}

        {/* Step 5: Media */}
        {step === 5 && (
          <div className="space-y-4">
            <p className="text-muted-foreground">
              Upload audio/video snimaka biće dostupan uskoro.
            </p>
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
