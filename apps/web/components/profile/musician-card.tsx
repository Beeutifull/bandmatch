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
  /** Škola čiji je muzičar verifikovani polaznik (bedž na kartici). */
  school?: { name: string } | null;
  /** "glass" applies the landing-style glassmorphism surface + glow (used on dashboard). */
  variant?: "default" | "glass";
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
  school,
  variant = "default",
}: MusicianCardProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();
  const primary = instruments.find((i) => i.isPrimary);
  const otherInstruments = instruments.filter((i) => !i.isPrimary);

  const glass = variant === "glass";
  // Glass variant uses theme-aware tokens (foreground/card/border) so it works in
  // both light and dark — translucent card + blur reads as glass over the page texture.
  const cardClass = glass
    ? "relative rounded-2xl p-5 h-full flex flex-col gap-4 bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border transition-all duration-200 hover:border-[#88cb10]/60 hover:-translate-y-0.5 hover:shadow-[0_14px_44px_-14px_rgba(136,203,16,0.3)]"
    : "relative bg-card border border-border rounded-2xl p-5 h-full flex flex-col gap-4 transition-colors duration-200 hover:border-primary/40";

  // Pill styles — glass variant gets a crisper bordered hierarchy (landing language)
  const instrPillClass = glass
    ? "inline-flex items-center gap-1 rounded-xl bg-primary/15 border border-primary/30 text-primary px-3 py-1.5 text-xs font-medium"
    : "inline-flex items-center gap-1 rounded-xl bg-primary/10 text-primary px-3 py-1.5 text-xs font-medium";
  const levelPillClass = glass
    ? "inline-flex items-center gap-1 rounded-xl bg-foreground/[0.06] border border-border text-muted-foreground px-3 py-1.5 text-xs font-medium"
    : "inline-flex items-center gap-1 rounded-xl bg-secondary text-muted-foreground px-3 py-1.5 text-xs font-medium";
  const otherInstrClass = glass
    ? "text-xs text-muted-foreground bg-foreground/[0.05] border border-border rounded-lg px-2 py-0.5"
    : "text-xs text-muted-foreground bg-secondary/50 rounded-lg px-2 py-0.5";
  const genrePillClass = glass
    ? "inline-flex items-center rounded-full bg-foreground/[0.06] border border-border text-foreground/75 px-2.5 py-0.5 text-xs font-medium"
    : "inline-flex items-center rounded-full bg-secondary text-secondary-foreground px-2.5 py-0.5 text-xs font-medium";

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
      <div className={cardClass}>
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

        {/* Bedž škole. Nije link jer je cela kartica već link ka profilu. */}
        {school && (
          <span className="inline-flex max-w-full items-center gap-1.5 self-start rounded-2xl border border-[#e7c021]/40 bg-[#e7c021]/10 px-3 py-1 text-xs font-medium text-[#8a6f00] dark:text-[#e7c021]">
            <GraduationCap className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Polaznik · {school.name}</span>
          </span>
        )}

        {/* Primary instrument + experience */}
        <div className="flex items-center gap-2 flex-wrap">
          {primary && (
            <span className={instrPillClass}>
              <Music className="h-3 w-3" />
              {primary.instrument.name}
            </span>
          )}
          <span className={levelPillClass}>
            <GraduationCap className="h-3 w-3" />
            {EXP_LABELS[experienceLevel] ?? experienceLevel}
          </span>
        </div>

        {/* Other instruments */}
        {otherInstruments.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {otherInstruments.map((i, idx) => (
              <span key={idx} className={otherInstrClass}>
                {i.instrument.name}
              </span>
            ))}
          </div>
        )}

        {/* Genre tags */}
        <div className="flex flex-wrap gap-1.5 mt-auto">
          {genres.slice(0, 4).map((g, i) => (
            <span key={i} className={genrePillClass}>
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
