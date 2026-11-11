"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { PortraitSrcs } from "@/lib/landing/data";
import { AnimatedGradientBg } from "./AnimatedGradientBg";
import { MatchCard } from "./MatchCard";
import { VideoBackground } from "./VideoBackground";

type Props = {
  musicianCount: number;
  bandCount: number;
  portraitSrcs: PortraitSrcs;
};

const HERO_CARDS = [
  { portraitId: 1, name: "Ana P.", role: "Vokal · Pop, R&B", matchPct: 87 },
  {
    portraitId: 0,
    name: "Zvuk BG",
    role: "Bend · Rock",
    badge: { label: "Traži vokala", tone: "warm" as const },
  },
  {
    portraitId: 2,
    name: "Marko D.",
    role: "Gitara · Rock",
    badge: { label: "Jam Session", tone: "violet" as const },
  },
] as const;

export function HeroSection({ musicianCount, bandCount, portraitSrcs }: Props) {
  return (
    <section className="relative isolate overflow-hidden min-h-[calc(100vh+5rem)] flex items-center pt-28 pb-20 px-6 md:px-12 lg:px-20">
      <div className="absolute inset-0 -z-10">
        <AnimatedGradientBg />
        <VideoBackground
          src="/landing/hero-loop.mp4"
          srcMobile="/landing/hero-loop-mobile.mp4"
          poster="/landing/hero-poster.jpg"
          gradient="bg-transparent"
          className="absolute inset-0 w-full h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1a1523]/30 via-[#2d1b4e]/50 to-[#0a0a14]/80" />
      </div>

      <div className="absolute top-[-200px] right-[-100px] w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(157,68,204,0.25)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute bottom-[-150px] left-[-80px] w-[400px] h-[400px] rounded-full bg-[radial-gradient(circle,rgba(136,203,16,0.12)_0%,transparent_70%)] pointer-events-none" />

      <div className="relative z-10 max-w-7xl 2xl:max-w-[88rem] mx-auto flex flex-col lg:flex-row items-center gap-12 2xl:gap-20">
        {/* LCP blok (naslov + CTA): CSS animacija samo pomera, ne kreće od
            opacity:0, pa je tekst vidljiv odmah iz server HTML-a, bez čekanja
            na hidraciju framer-motion-a. */}
        <div className="flex-1 max-w-2xl bm-hero-rise">
          <div className="inline-flex items-center gap-2 bg-[rgba(136,203,16,0.12)] border border-[rgba(136,203,16,0.25)] text-[#88cb10] px-4 py-1.5 rounded-full text-sm font-medium mb-8">
            <span className="w-2 h-2 rounded-full bg-[#88cb10] animate-pulse" />
            {musicianCount + bandCount} muzičara aktivno traži saradnju
          </div>

          <h1 className="text-5xl md:text-5xl lg:text-6xl 2xl:text-7xl font-black text-white leading-[1.05] tracking-tight mb-6 2xl:mb-8">
            Pronađi muzičare.
            <br />
            Napravi bend.
            <br />
            <span className="bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">
              Zasviraj.
            </span>
          </h1>

          <p className="text-lg 2xl:text-xl text-white/55 leading-relaxed mb-10 max-w-lg 2xl:max-w-xl">
            Prva platforma za povezivanje muzičara u Srbiji. Od prve probe do bine — sve počinje
            ovde.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-4">
            <Link
              href="/registracija"
              className="group inline-flex w-full sm:w-auto justify-center sm:justify-start items-center bg-[#88cb10] text-[#0c0a10] px-7 py-3.5 rounded-xl text-base font-semibold transition-all hover:bg-[#7ab80e] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(136,203,16,0.4)]"
            >
              Registruj se besplatno
              <ArrowRight className="h-5 w-5 ml-2 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/pretraga"
              className="inline-flex w-full sm:w-auto justify-center sm:justify-start items-center bg-white/10 text-white px-7 py-3.5 rounded-xl text-base font-semibold border border-white/20 backdrop-blur transition-all hover:bg-white/15"
            >
              Pretraži muzičare
            </Link>
          </div>
          <p className="mt-4 text-sm text-white/70">
            Već imaš nalog?{" "}
            <Link href="/prijava" className="font-semibold text-white underline underline-offset-4">
              Prijavi se
            </Link>
          </p>
        </div>

        <div className="hidden lg:block relative w-[360px] h-[400px] flex-shrink-0">
          {HERO_CARDS.map((card, i) => (
            <motion.div
              key={card.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: [0, -6, 0] }}
              transition={{
                opacity: { duration: 0.6, delay: 0.4 + i * 0.15 },
                y: { duration: 4 + i, repeat: Infinity, ease: "easeInOut" },
              }}
              className={
                i === 0
                  ? "absolute top-0 left-0 w-56"
                  : i === 1
                    ? "absolute top-24 right-0 w-52"
                    : "absolute bottom-5 left-8 w-60"
              }
            >
              <MatchCard
                portraitId={card.portraitId}
                portraitSrc={portraitSrcs[card.portraitId] ?? null}
                name={card.name}
                role={card.role}
                matchPct={"matchPct" in card ? card.matchPct : undefined}
                badge={"badge" in card ? card.badge : undefined}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
