"use client";

import { Heart, Info, MapPin, Music, Star, UsersRound, Zap } from "lucide-react";
import { useState } from "react";
import type { MusicianBreakdown } from "@/lib/matching";

interface MatchCardProps {
  score: number;
  breakdown: MusicianBreakdown;
}

function barColor(score: number) {
  if (score >= 75) return "from-green-500 to-emerald-400";
  if (score >= 50) return "from-amber-500 to-yellow-400";
  return "from-purple-500 to-indigo-400";
}

const FACTORS: {
  key: keyof MusicianBreakdown;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "genre", label: "Žanrovi", icon: Music },
  { key: "intent", label: "Cilj", icon: Zap },
  { key: "location", label: "Lokacija", icon: MapPin },
  { key: "instrument", label: "Instrumenti", icon: Star },
  { key: "experience", label: "Iskustvo", icon: UsersRound },
  { key: "availability", label: "Dostupnost", icon: Heart },
];

export function MatchCard({ score, breakdown }: MatchCardProps) {
  const rounded = Math.round(score);
  const [infoOpen, setInfoOpen] = useState(false);
  return (
    <div className="rounded-2xl bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border p-5 md:p-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">Podudaranje sa tvojim profilom</h2>
          <button
            type="button"
            onClick={() => setInfoOpen((o) => !o)}
            className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            aria-label="Šta znači podudaranje?"
            aria-expanded={infoOpen}
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>
        <span className="text-2xl font-bold tabular-nums">{rounded}%</span>
      </div>
      {infoOpen && (
        <p className="text-xs text-muted-foreground -mt-1 mb-3 leading-relaxed">
          Pokazuje koliko vam se poklapaju žanrovi, cilj, lokacija, instrumenti, iskustvo i
          dostupnost.
        </p>
      )}
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden mb-4">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${barColor(rounded)} transition-all duration-500`}
          style={{ width: `${rounded}%` }}
        />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {FACTORS.map(({ key, label, icon: Icon }) => {
          const v = Math.round(breakdown[key] * 100);
          return (
            <div
              key={key}
              className="flex items-center gap-2 rounded-xl bg-secondary/40 border border-border px-3 py-2"
            >
              <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-xs text-muted-foreground flex-1">{label}</span>
              <span className="text-xs font-semibold tabular-nums">{v}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
