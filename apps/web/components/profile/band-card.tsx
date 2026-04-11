"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, Users } from "lucide-react";

interface BandCardProps {
  user: { id: string; name: string; image: string | null; createdAt: Date };
  name: string;
  city: string;
  membersCount: number;
  genres: { genre: { name: string } }[];
  instrumentNeeds: {
    instrument: { name: string };
    urgency: string;
  }[];
}

const URGENCY_CLASSES: Record<string, string> = {
  LOW: "bg-secondary text-secondary-foreground",
  NORMAL: "bg-primary/10 text-primary",
  HIGH: "bg-destructive/10 text-destructive",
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

export function BandCard({
  user,
  name,
  city,
  membersCount,
  genres,
  instrumentNeeds,
}: BandCardProps) {
  const [saved, setSaved] = useState(false);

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
            className={`h-12 w-12 rounded-xl bg-gradient-to-br ${getGradient(name)} flex items-center justify-center shrink-0`}
          >
            <span className="text-lg font-bold text-white">
              {name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate text-card-foreground">
              {name}
            </p>
            <p className="text-sm text-muted-foreground">{city}</p>
          </div>
        </div>

        {/* Bend badge + member count */}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-lg bg-primary/10 text-primary px-2.5 py-1 text-xs font-medium">
            Bend
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            {membersCount} {membersCount === 1 ? "clan" : membersCount < 5 ? "clana" : "clanova"}
          </span>
        </div>

        {/* Genre tags */}
        <div className="flex flex-wrap gap-1.5">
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

        {/* Instrument needs with urgency coloring */}
        {instrumentNeeds.length > 0 && (
          <div className="mt-auto space-y-1.5 pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">
              Trazi:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {instrumentNeeds.map((need, i) => (
                <span
                  key={i}
                  className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium ${
                    URGENCY_CLASSES[need.urgency] ?? URGENCY_CLASSES.NORMAL
                  }`}
                >
                  {need.instrument.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}
