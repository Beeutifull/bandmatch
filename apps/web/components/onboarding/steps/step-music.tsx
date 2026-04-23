"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EXP_LEVELS = [
  { value: "BEGINNER", label: "Početnik" },
  { value: "INTERMEDIATE", label: "Srednji nivo" },
  { value: "ADVANCED", label: "Napredni" },
  { value: "PROFESSIONAL", label: "Profesionalac" },
] as const;

type SkillLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";

export interface MusicInstrumentPick {
  instrumentId: string;
  skillLevel: SkillLevel;
  isPrimary: boolean;
}

export interface StepMusicData {
  experienceLevel: SkillLevel | "";
  instrumentIds: MusicInstrumentPick[];
  genreIds: string[];
}

interface Props {
  defaultValues: Partial<StepMusicData>;
  instruments: { id: string; name: string; category: string | null }[];
  genres: { id: string; name: string }[];
  errors?: Partial<Record<keyof StepMusicData, string>>;
  onChange: (data: StepMusicData) => void;
}

export function StepMusic({ defaultValues, instruments, genres, errors, onChange }: Props) {
  const [expLevel, setExpLevel] = useState<SkillLevel | "">(
    (defaultValues.experienceLevel as SkillLevel) ?? "",
  );
  const [picks, setPicks] = useState<MusicInstrumentPick[]>(
    defaultValues.instrumentIds ?? [],
  );
  const [genreIds, setGenreIds] = useState<string[]>(defaultValues.genreIds ?? []);

  const emit = (next: Partial<StepMusicData>) => {
    const merged: StepMusicData = {
      experienceLevel: expLevel,
      instrumentIds: picks,
      genreIds,
      ...next,
    };
    onChange(merged);
  };

  const toggleInstrument = (id: string) => {
    const exists = picks.find((p) => p.instrumentId === id);
    const next = exists
      ? picks.filter((p) => p.instrumentId !== id)
      : [...picks, { instrumentId: id, skillLevel: "INTERMEDIATE" as SkillLevel, isPrimary: picks.length === 0 }];
    setPicks(next);
    emit({ instrumentIds: next });
  };

  const setPrimary = (id: string) => {
    const next = picks.map((p) => ({ ...p, isPrimary: p.instrumentId === id }));
    setPicks(next);
    emit({ instrumentIds: next });
  };

  const toggleGenre = (id: string) => {
    const next = genreIds.includes(id) ? genreIds.filter((g) => g !== id) : [...genreIds, id];
    setGenreIds(next);
    emit({ genreIds: next });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Muzika</h2>
        <p className="text-muted-foreground">Šta sviraš, na kom nivou, šta slušaš.</p>
      </div>

      <div className="space-y-2">
        <Label>
          Nivo iskustva <span className="text-destructive">*</span>
        </Label>
        <Select
          value={expLevel}
          onValueChange={(v) => {
            setExpLevel(v as SkillLevel);
            emit({ experienceLevel: v as SkillLevel });
          }}
        >
          <SelectTrigger aria-invalid={!!errors?.experienceLevel}>
            <SelectValue placeholder="Izaberi nivo" />
          </SelectTrigger>
          <SelectContent>
            {EXP_LEVELS.map((l) => (
              <SelectItem key={l.value} value={l.value}>
                {l.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors?.experienceLevel && (
          <p className="text-sm text-destructive">{errors.experienceLevel}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>
          Instrumenti <span className="text-destructive">*</span>
        </Label>
        <p className="text-xs text-muted-foreground">
          Klikni da dodaš/skloniš. Klikom na ✦ postavljaš primarni instrument.
        </p>
        <div className="flex flex-wrap gap-2">
          {instruments.map((ins) => {
            const pick = picks.find((p) => p.instrumentId === ins.id);
            return (
              <Badge
                key={ins.id}
                variant={pick ? "default" : "secondary"}
                className={`cursor-pointer px-3 py-1.5 text-sm transition-all ${
                  pick
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "bg-secondary/50 text-muted-foreground hover:bg-secondary border border-border"
                }`}
                onClick={() => toggleInstrument(ins.id)}
              >
                {ins.name}
                {pick && (
                  <button
                    type="button"
                    className="ml-1 opacity-70 hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPrimary(ins.id);
                    }}
                    aria-label="Postavi kao primarni"
                  >
                    {pick.isPrimary ? "★" : "✦"}
                  </button>
                )}
              </Badge>
            );
          })}
        </div>
        {errors?.instrumentIds && (
          <p className="text-sm text-destructive">{errors.instrumentIds}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label>
          Žanrovi <span className="text-destructive">*</span>
        </Label>
        <div className="flex flex-wrap gap-2">
          {genres.map((g) => {
            const on = genreIds.includes(g.id);
            return (
              <Badge
                key={g.id}
                variant={on ? "default" : "secondary"}
                className={`cursor-pointer px-3 py-1.5 text-sm transition-all ${
                  on
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "bg-secondary/50 text-muted-foreground hover:bg-secondary border border-border"
                }`}
                onClick={() => toggleGenre(g.id)}
              >
                {g.name}
              </Badge>
            );
          })}
        </div>
        {errors?.genreIds && <p className="text-sm text-destructive">{errors.genreIds}</p>}
      </div>
    </div>
  );
}
