import { getLandingStats, getPortraitSrcs, getPortraitMedia } from "@/lib/landing/data";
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
  const gridMedia = getPortraitMedia([1, 2, 3, 4, 5, 6, 7, 8]);
  const ctaFaces = [1, 2, 3, 4, 5, 6, 7, 8]
    .map((id) => portraitSrcs[id])
    .filter((s): s is string => Boolean(s));

  return (
    <div className="bm-landing -mt-20 bg-[#0a0a14]">
      <HeroSection
        musicianCount={stats.musicianCount}
        bandCount={stats.bandCount}
        portraitSrcs={portraitSrcs}
      />
      <StatsSection />
      <MatchShowcase portraitSrcs={portraitSrcs} />
      <HowItWorks faces={[portraitSrcs[1] ?? null, portraitSrcs[2] ?? null, portraitSrcs[3] ?? null]} />
      <MusiciansGrid media={gridMedia} />
      <UseCases />
      <FinalCta faces={ctaFaces} />
    </div>
  );
}
