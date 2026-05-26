import { getLandingStats } from "@/lib/landing/data";
import { HeroSection } from "@/components/landing/HeroSection";
import { StatsSection } from "@/components/landing/StatsSection";
import { MatchShowcase } from "@/components/landing/MatchShowcase";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { MusiciansGrid } from "@/components/landing/MusiciansGrid";
import { UseCases } from "@/components/landing/UseCases";
import { FinalCta } from "@/components/landing/FinalCta";

export default async function HomePage() {
  const stats = await getLandingStats();

  return (
    <div className="-mt-20 bg-[#0a0a14]">
      <HeroSection musicianCount={stats.musicianCount} bandCount={stats.bandCount} />
      <StatsSection stats={stats} />
      <MatchShowcase />
      <HowItWorks />
      <MusiciansGrid />
      <UseCases />
      <FinalCta totalMembers={stats.musicianCount + stats.bandCount} />
    </div>
  );
}
