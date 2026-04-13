"use client";

import { GraduationCap, Heart, Info, MapPin, Music, Star } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { toggleSave } from "@/actions/saved";
import { UserAvatar } from "@/components/shared/user-avatar";

interface MusicianCardProps {
  user: { id: string; name: string; image: string | null; createdAt: Date };
  city: string;
  experienceLevel: string;
  instruments: { instrument: { name: string }; isPrimary: boolean }[];
  genres: { genre: { name: string } }[];
  matchScore?: number;
  initialSaved?: boolean;
}

const EXP_LABELS: Record<string, string> = {
  BEGINNER: "Početnik",
  INTERMEDIATE: "Srednji nivo",
  ADVANCED: "Napredni",
  PROFESSIONAL: "Profesionalac",
};

function getMatchBarColor(score: number) {
  if (score >= 75) return "from-green-500 to-emerald-400";
  if (score >= 50) return "from-amber-500 to-yellow-400";
  return "from-purple-500 to-indigo-400";
}

export function MusicianCard({
  user,
  city,
  experienceLevel,
  instruments,
  genres,
  matchScore,
  initialSaved = false,
}: MusicianCardProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();
  const primary = instruments.find((i) => i.isPrimary);
  const otherInstruments = instruments.filter((i) => !i.isPrimary);

  function handleToggleSave(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const previous = saved;
    setSaved(!saved); // optimistic
    startTransition(async () => {
      try {
        const result = await toggleSave(user.id);
        setSaved(result.saved);
      } catch {
        setSaved(previous); // rollback
        toast.error("Nije moguće sačuvati profil.");
      }
    });
  }

  return (
    <Link href={`/profil/${user.id}`} className="group block h-full">
      <div className="relative bg-card border border-border rounded-2xl p-5 h-full flex flex-col gap-4 transition-colors duration-200 hover:border-primary/40">
        {/* Save button */}
        <button
          type="button"
          onClick={handleToggleSave}
          disabled={isPending}
          className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-secondary transition-colors z-10 disabled:opacity-60"
          aria-label={saved ? "Ukloni iz sačuvanih" : "Sačuvaj"}
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              saved ? "fill-destructive text-destructive" : "text-muted-foreground"
            }`}
          />
        </button>

        {/* Avatar + Name */}
        <div className="flex items-center gap-3.5">
          <UserAvatar
            name={user.name}
            image={user.image}
            className="h-14 w-14 rounded-2xl shrink-0 shadow-md"
            fallbackClassName="rounded-2xl text-xl"
          />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-base truncate">{user.name}</p>
            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
              <MapPin className="h-3 w-3 shrink-0" />
              <span>{city}</span>
            </div>
          </div>
        </div>

        {/* Primary instrument + experience */}
        <div className="flex items-center gap-2 flex-wrap">
          {primary && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-primary/10 text-primary px-3 py-1.5 text-xs font-medium">
              <Music className="h-3 w-3" />
              {primary.instrument.name}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-xl bg-secondary text-muted-foreground px-3 py-1.5 text-xs font-medium">
            <GraduationCap className="h-3 w-3" />
            {EXP_LABELS[experienceLevel] ?? experienceLevel}
          </span>
        </div>

        {/* Other instruments */}
        {otherInstruments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {otherInstruments.map((i, idx) => (
              <span
                key={idx}
                className="text-xs text-muted-foreground bg-secondary/50 rounded-lg px-2 py-0.5"
              >
                {i.instrument.name}
              </span>
            ))}
          </div>
        )}

        {/* Genre tags */}
        <div className="flex flex-wrap gap-1.5 mt-auto">
          {genres.slice(0, 4).map((g, i) => (
            <span
              key={i}
              className="inline-flex items-center rounded-full bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-medium"
            >
              {g.genre.name}
            </span>
          ))}
          {genres.length > 4 && (
            <span className="inline-flex items-center rounded-full bg-secondary text-muted-foreground px-2.5 py-0.5 text-xs">
              +{genres.length - 4}
            </span>
          )}
        </div>

        {/* Match bar */}
        {matchScore !== undefined && (
          <div className="pt-3 border-t border-border group/match relative">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-muted-foreground flex items-center gap-1 cursor-help">
                <Star className="h-3 w-3" /> Podudaranje
                <Info className="h-3 w-3" />
              </span>
              <span className="text-xs font-semibold">{matchScore}%</span>
            </div>
            {/* Tooltip */}
            <div className="absolute bottom-full left-0 right-0 mb-2 p-3 bg-popover border border-border rounded-xl shadow-lg text-xs text-muted-foreground hidden group-hover/match:block z-20">
              <p className="font-medium text-foreground mb-1">Šta znači podudaranje?</p>
              <p>
                Pokazuje koliko vam se poklapaju žanrovi, instrumenti, lokacija i iskustvo. Što je
                veći procenat, veća je šansa za uspešnu saradnju.
              </p>
            </div>
            <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${getMatchBarColor(matchScore)} transition-all duration-500`}
                style={{ width: `${matchScore}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}
