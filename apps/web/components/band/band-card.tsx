"use client";

import { Users } from "lucide-react";
import Link from "next/link";

interface BandCardProps {
  id: string;
  name: string;
  city: string;
  memberCount: number;
  genres: { genre: { name: string } }[];
  instrumentNeeds: { instrument: { name: string }; urgency: string }[];
}

export function BandCard({ id, name, city, memberCount, genres, instrumentNeeds }: BandCardProps) {
  return (
    <Link href={`/bend/${id}`} className="group block h-full">
      <div className="h-full bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-4 space-y-3 transition-all duration-200 hover:border-[#88cb10]/50 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-14px_rgba(136,203,16,0.3)]">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white font-bold text-lg">
            {name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold truncate">{name}</p>
            <p className="text-xs text-muted-foreground">{city}</p>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5" /> {memberCount}
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          {genres.slice(0, 3).map((g, i) => (
            <span
              key={i}
              className="bg-secondary text-secondary-foreground px-2 py-0.5 rounded-md text-[10px] font-semibold"
            >
              {g.genre.name}
            </span>
          ))}
        </div>
        {instrumentNeeds.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-2 border-t border-border">
            <span className="text-[10px] text-muted-foreground mr-1">Traži:</span>
            {instrumentNeeds.map((n, i) => (
              <span
                key={i}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${n.urgency === "HIGH" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}
              >
                {n.instrument.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
