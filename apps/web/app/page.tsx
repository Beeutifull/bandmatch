import { getLandingStats, getPortraitSrcs } from "@/lib/landing/data";
import { HeroSection } from "@/components/landing/HeroSection";

export const dynamic = "force-dynamic";

import { StatsSection } from "@/components/landing/StatsSection";
import { MatchShowcase } from "@/components/landing/MatchShowcase";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { MusiciansGrid } from "@/components/landing/MusiciansGrid";
import { UseCases } from "@/components/landing/UseCases";
import { FinalCta } from "@/components/landing/FinalCta";

export default async function HomePage() {
  const stats = await getLandingStats();
  const portraitSrcs = getPortraitSrcs([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

  return (
    <div className="-mt-20 bg-[#0a0a14]">
      <HeroSection
        musicianCount={stats.musicianCount}
        bandCount={stats.bandCount}
        portraitSrcs={portraitSrcs}
      />
      <StatsSection stats={stats} />
      <MatchShowcase portraitSrcs={portraitSrcs} />
      <HowItWorks />
      <MusiciansGrid portraitSrcs={portraitSrcs} />
      <UseCases />
      <FinalCta totalMembers={stats.musicianCount + stats.bandCount} />
    </div>
  );
}
