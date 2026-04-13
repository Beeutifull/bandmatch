"use client";

import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createBand, updateBand } from "@/actions/band";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FileUpload } from "@/components/ui/file-upload";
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

type ExistingBand = {
  name?: string;
  bio?: string;
  city?: string;
  foundedYear?: number | null;
  genres?: { genreId: string }[];
  instrumentNeeds?: {
    instrumentId: string;
    description?: string | null;
    urgency?: "LOW" | "NORMAL" | "HIGH";
  }[];
  rehearsalFreq?: string | null;
  hasGigs?: boolean;
  repertoireDesc?: string | null;
  websiteUrl?: string | null;
  instagramHandle?: string | null;
  youtubeUrl?: string | null;
  phone?: string | null;
};

interface BandFormProps {
  genres: { id: string; name: string; slug: string }[];
  instruments: {
    id: string;
    name: string;
    icon: string | null;
    category: string | null;
  }[];
  existing?: ExistingBand;
  bandId?: string;
  defaultStep?: number;
}

const URGENCY_OPTIONS = [
  { value: "LOW", label: "Nije hitno", color: "bg-secondary text-secondary-foreground" },
  { value: "NORMAL", label: "Normalno", color: "bg-primary/20 text-primary" },
  { value: "HIGH", label: "Hitno", color: "bg-destructive/20 text-destructive" },
] as const;

const TOTAL_STEPS = 6;

type InstrumentNeed = {
  instrumentId: string;
  description: string;
  urgency: "LOW" | "NORMAL" | "HIGH";
};

export function BandForm({ genres, instruments, existing, bandId, defaultStep }: BandFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [step, setStep] = useState(defaultStep ?? 1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1: Osnovne informacije
  const [name, setName] = useState(existing?.name ?? "");
  const [bio, setBio] = useState(existing?.bio ?? "");
  const [city, setCity] = useState(existing?.city ?? "");
  const [foundedYear, setFoundedYear] = useState<string>(existing?.foundedYear?.toString() ?? "");

  // Step 2: Zanrovi
  const [selectedGenreIds, setSelectedGenreIds] = useState<string[]>(
    existing?.genres?.map((g) => g.genreId) ?? [],
  );

  // Step 3: Sta trazimo
  const [instrumentNeeds, setInstrumentNeeds] = useState<InstrumentNeed[]>(
    existing?.instrumentNeeds?.map((n) => ({
      instrumentId: n.instrumentId,
      description: n.description ?? "",
      urgency: n.urgency ?? "NORMAL",
    })) ?? [],
  );
  const [newNeedInstrumentId, setNewNeedInstrumentId] = useState("");
  const [newNeedDescription, setNewNeedDescription] = useState("");
  const [newNeedUrgency, setNewNeedUrgency] = useState<"LOW" | "NORMAL" | "HIGH">("NORMAL");

  // Step 4: Detalji
  const [rehearsalFreq, setRehearsalFreq] = useState(existing?.rehearsalFreq ?? "");
  const [hasGigs, setHasGigs] = useState(existing?.hasGigs ?? false);
  const [repertoireDesc, setRepertoireDesc] = useState(existing?.repertoireDesc ?? "");

  // Step 5: Media
  const [mediaFiles, setMediaFiles] = useState<
    Array<{ url: string; title: string; type: "AUDIO" | "VIDEO" | "IMAGE" }>
  >([]);

  // Step 6: Linkovi
  const [websiteUrl, setWebsiteUrl] = useState(existing?.websiteUrl ?? "");
  const [instagramHandle, setInstagramHandle] = useState(existing?.instagramHandle ?? "");
  const [youtubeUrl, setYoutubeUrl] = useState(existing?.youtubeUrl ?? "");
  const [phone, setPhone] = useState(existing?.phone ?? "");

  function validateStep(currentStep: number): boolean {
    const newErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (name.length < 2) newErrors.name = "Ime benda mora imati bar 2 karaktera";
      if (bio.length < 10) newErrors.bio = "Bio mora imati bar 10 karaktera";
      if (city.length < 2) newErrors.city = "Unesite grad";
      if (
        foundedYear &&
        (Number(foundedYear) < 1950 || Number(foundedYear) > new Date().getFullYear())
      ) {
        newErrors.foundedYear = "Unesite validnu godinu";
      }
    }

    if (currentStep === 2 && selectedGenreIds.length === 0) {
      newErrors.genres = "Izaberite bar jedan zanr";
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

  function toggleGenre(genreId: string) {
    setSelectedGenreIds((prev) =>
      prev.includes(genreId) ? prev.filter((id) => id !== genreId) : [...prev, genreId],
    );
    setErrors((prev) => {
      return Object.fromEntries(Object.entries(prev).filter(([k]) => k !== "genres"));
    });
  }

  function addInstrumentNeed() {
    if (!newNeedInstrumentId) return;
    if (instrumentNeeds.some((n) => n.instrumentId === newNeedInstrumentId)) return;

    setInstrumentNeeds((prev) => [
      ...prev,
      {
        instrumentId: newNeedInstrumentId,
        description: newNeedDescription,
        urgency: newNeedUrgency,
      },
    ]);
    setNewNeedInstrumentId("");
    setNewNeedDescription("");
    setNewNeedUrgency("NORMAL");
  }

  function removeInstrumentNeed(instrumentId: string) {
    setInstrumentNeeds((prev) => prev.filter((n) => n.instrumentId !== instrumentId));
  }

  function getInstrumentName(id: string) {
    return instruments.find((i) => i.id === id)?.name ?? id;
  }

  function getUrgencyInfo(urgency: string) {
    return URGENCY_OPTIONS.find((u) => u.value === urgency) ?? URGENCY_OPTIONS[1];
  }

  function handleSave() {
    if (!validateStep(step)) return;

    const data = {
      name,
      bio,
      city,
      foundedYear: foundedYear ? Number(foundedYear) : undefined,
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
        const result = bandId ? await updateBand(bandId, data) : await createBand(data);

        if (result && "error" in result) {
          toast.error(result.error);
        } else if (result && "success" in result) {
          if (mediaFiles.length > 0) {
            const { saveMedia } = await import("@/actions/profile");
            await saveMedia(mediaFiles);
          }
          toast.success(bandId ? "Bend je uspesno azuriran!" : "Bend je uspesno kreiran!");
          const redirectId = bandId ?? ("bandId" in result ? result.bandId : bandId);
          router.push(`/bend/${redirectId}`);
        }
      } catch (_error: unknown) {
        toast.error("Greška pri čuvanju benda. Pokušaj ponovo.");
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
            {step === 1 && "\uD83C\uDFA4 Osnovne informacije"}
            {step === 2 && "\uD83C\uDFB5 Zanrovi"}
            {step === 3 && "\uD83D\uDD0D Sta trazimo"}
            {step === 4 && "\u2699\uFE0F Detalji"}
            {step === 5 && "\uD83D\uDCF8 Mediji"}
            {step === 6 && "\uD83D\uDD17 Linkovi"}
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
        {/* Step 1: Osnovne informacije */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Ime benda</Label>
              <Input
                id="name"
                placeholder="npr. SuperVoice"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                placeholder="Opisite vas bend..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
              />
              {errors.bio && <p className="text-sm text-destructive">{errors.bio}</p>}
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
                <p className="text-sm text-destructive">{errors.foundedYear}</p>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Zanrovi */}
        {step === 2 && (
          <div className="space-y-4">
            <Label>Izaberite zanrove</Label>
            {errors.genres && <p className="text-sm text-destructive">{errors.genres}</p>}
            <div className="flex flex-wrap gap-2">
              {genres.map((genre) => (
                <Badge
                  key={genre.id}
                  variant={selectedGenreIds.includes(genre.id) ? "default" : "secondary"}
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
              <p className="text-sm text-muted-foreground">Izabrano: {selectedGenreIds.length}</p>
            )}
          </div>
        )}

        {/* Step 3: Sta trazimo - instrument needs */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Dodajte instrumente koje trazite za vas bend i oznacite hitnost.
            </p>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-2">
                  <Label>Instrument</Label>
                  <Select value={newNeedInstrumentId} onValueChange={setNewNeedInstrumentId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Izaberite instrument" />
                    </SelectTrigger>
                    <SelectContent>
                      {instruments
                        .filter((inst) => !instrumentNeeds.some((n) => n.instrumentId === inst.id))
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
                  <Select
                    value={newNeedUrgency}
                    onValueChange={(v) => setNewNeedUrgency(v as "LOW" | "NORMAL" | "HIGH")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {URGENCY_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Opis (opciono)</Label>
                <Input
                  placeholder="npr. Trazimo iskusnog gitaristu za rock bend"
                  value={newNeedDescription}
                  onChange={(e) => setNewNeedDescription(e.target.value)}
                />
              </div>

              <Button
                type="button"
                onClick={addInstrumentNeed}
                disabled={!newNeedInstrumentId}
                className="self-start"
              >
                Dodaj
              </Button>
            </div>

            {instrumentNeeds.length > 0 && (
              <div className="space-y-2">
                <Label>Potrebni instrumenti</Label>
                <div className="space-y-2">
                  {instrumentNeeds.map((need) => {
                    const urgencyInfo = getUrgencyInfo(need.urgency);
                    return (
                      <div
                        key={need.instrumentId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-medium">
                            {getInstrumentName(need.instrumentId)}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${urgencyInfo.color}`}
                          >
                            {urgencyInfo.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeInstrumentNeed(need.instrumentId)}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label={`Ukloni ${getInstrumentName(need.instrumentId)}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Detalji */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rehearsalFreq">Ucestalost proba</Label>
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
                onCheckedChange={(checked) => setHasGigs(checked === true)}
              />
              <Label htmlFor="hasGigs" className="cursor-pointer">
                Imamo svirke / nastupe
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="repertoireDesc">Opis repertoara</Label>
              <Textarea
                id="repertoireDesc"
                placeholder="Opisite repertoar vaseg benda..."
                value={repertoireDesc}
                onChange={(e) => setRepertoireDesc(e.target.value)}
                rows={4}
              />
            </div>
          </div>
        )}

        {/* Step 5: Mediji */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium mb-2">Audio snimci</h3>
              <p className="text-xs text-muted-foreground mb-3">
                Dodaj demo snimke, pesme, ili snimke sa proba (MP3, WAV, do 20MB)
              </p>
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
                <div className="mt-3 space-y-2">
                  {mediaFiles
                    .filter((m) => m.type === "AUDIO")
                    .map((m, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between bg-secondary/50 rounded-lg p-2 text-sm"
                      >
                        <span className="truncate">{m.title}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setMediaFiles((prev) => prev.filter((_, idx) => idx !== i))
                          }
                          className="text-destructive text-xs"
                        >
                          Ukloni
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
            <div>
              <h3 className="font-medium mb-2">Video snimci</h3>
              <p className="text-xs text-muted-foreground mb-3">
                Dodaj video sa nastupa ili proba (MP4, WebM, do 100MB)
              </p>
              <FileUpload
                type="video"
                onUpload={(url, fileName) => {
                  setMediaFiles((prev) => [
                    ...prev,
                    { url, title: fileName, type: "VIDEO" as const },
                  ]);
                }}
              />
            </div>
          </div>
        )}

        {/* Step 6: Linkovi */}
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
          <Button type="button" variant="outline" onClick={handleBack} disabled={step === 1}>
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
              <Check className="h-4 w-4 mr-1" /> {isPending ? "Cuvanje..." : "Sacuvaj"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
