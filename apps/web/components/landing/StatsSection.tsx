"use client";

import type { LandingStats } from "@/lib/landing/data";

type Props = { stats: LandingStats };

export function StatsSection({ stats }: Props) {
  return (
    <section className="min-h-[280px] flex items-center justify-center bg-[#0a0a14] border-y border-white/5">
      <div className="text-center text-white/40">
        <div className="text-xs uppercase tracking-widest">02 · Stats</div>
        <div className="text-sm mt-2">
          {stats.musicianCount} muz · {stats.bandCount} bendova · {stats.cityCount} gradova · stub
        </div>
      </div>
    </section>
  );
}
