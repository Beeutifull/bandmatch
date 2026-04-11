"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";

interface MusicianCardProps {
  user: { id: string; name: string; image: string | null; createdAt: Date };
  city: string;
  experienceLevel: string;
  instruments: { instrument: { name: string }; isPrimary: boolean }[];
  genres: { genre: { name: string } }[];
  matchScore?: number;
}

const EXP_LABELS: Record<string, string> = {
  BEGINNER: "Pocetnik",
  INTERMEDIATE: "Srednji nivo",
  ADVANCED: "Napredni",
  PROFESSIONAL: "Profesionalac",
};

const AVATAR_GRADIENTS = [
  "from-purple-500 to-indigo-600",
  "from-pink-500 to-rose-600",
  "from-cyan-500 to-blue-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
];

function getGradient(name: string) {
  const index = name.charCodeAt(0) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[index];
}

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
}: MusicianCardProps) {
  const [saved, setSaved] = useState(false);
  const primary = instruments.find((i) => i.isPrimary);

  return (
    <Link href={`/profil/${user.id}`} className="group block h-full">
      <div className="relative bg-card border border-border rounded-2xl p-4 h-full flex flex-col gap-3 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-primary/40">
        {/* Save button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSaved(!saved);
          }}
          className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-secondary transition-colors z-10"
          aria-label={saved ? "Ukloni iz sacuvanih" : "Sacuvaj"}
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              saved
                ? "fill-destructive text-destructive"
                : "text-muted-foreground"
            }`}
          />
        </button>

        {/* Avatar + info */}
        <div className="flex items-center gap-3">
          <div
            className={`h-12 w-12 rounded-xl bg-gradient-to-br ${getGradient(user.name)} flex items-center justify-center shrink-0`}
          >
            <span className="text-lg font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate text-card-foreground">
              {user.name}
            </p>
            <p className="text-sm text-muted-foreground">{city}</p>
          </div>
        </div>

        {/* Primary instrument badge */}
        {primary && (
          <span className="inline-flex items-center self-start rounded-lg bg-primary/10 text-primary px-2.5 py-1 text-xs font-medium">
            {primary.instrument.name}
          </span>
        )}

        {/* Experience */}
        <p className="text-xs text-muted-foreground">
          {EXP_LABELS[experienceLevel] ?? experienceLevel}
        </p>

        {/* Genre tags */}
        <div className="flex flex-wrap gap-1.5 mt-auto">
          {genres.slice(0, 3).map((g, i) => (
            <span
              key={i}
              className="inline-flex items-center rounded-full bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-medium"
            >
              {g.genre.name}
            </span>
          ))}
          {genres.length > 3 && (
            <span className="inline-flex items-center rounded-full bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-medium">
              +{genres.length - 3}
            </span>
          )}
        </div>

        {/* Match bar */}
        {matchScore !== undefined && (
          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">Podudaranje</span>
              <span className="text-xs font-semibold text-card-foreground">
                {matchScore}%
              </span>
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
