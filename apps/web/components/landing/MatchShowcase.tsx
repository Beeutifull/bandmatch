"use client";

import Image from "next/image";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useRef } from "react";
import { GridBackground } from "./GridBackground";
import type { PortraitSrcs } from "@/lib/landing/data";

const CHIPS = ["Rock", "Beograd", "Gitara", "Pop", "Jazz", "Novi Sad", "Vokal", "Jam"];
const ACTIVE_CHIPS = new Set(["Rock", "Beograd", "Gitara"]);

type Result = {
  portraitId: number;
  name: string;
  sub: string;
  status: string;
  isBand?: boolean;
  bandGradient?: string;
  tags: string[];
};

// Real people + a band, all fitting the active search (Rock · Beograd · Gitara).
// The story: a band looking for YOU, a guitarist who's free, a singer chasing a rock band.
const RESULTS: Result[] = [
  {
    portraitId: 0,
    name: "Zvuk BG",
    sub: "Rock bend · Beograd",
    status: "Traži gitaristu",
    isBand: true,
    bandGradient: "from-[#c36fef] to-[#2563eb]",
    tags: ["Rock", "Beograd", "Gitara"],
  },
  {
    portraitId: 2,
    name: "Marko D.",
    sub: "Gitara · Rock · Beograd",
    status: "Slobodan za svirku",
    tags: ["Gitara", "Rock", "Beograd"],
  },
  {
    portraitId: 1,
    name: "Ana P.",
    sub: "Vokal · Beograd",
    status: "Traži rock bend",
    tags: ["Beograd", "Rock"],
  },
];

type Props = { portraitSrcs: PortraitSrcs };

function Chip({
  label,
  isActive,
  progress,
  index,
  total,
}: {
  label: string;
  isActive: boolean;
  progress: MotionValue<number>;
  index: number;
  total: number;
}) {
  const opacity = useTransform(progress, [index / total, (index + 1) / total], [0.3, 1]);

  return (
    <motion.span
      style={{ opacity }}
      className={`px-4 py-1.5 rounded-full text-sm font-medium border ${
        isActive
          ? "bg-[rgba(136,203,16,0.15)] border-[rgba(136,203,16,0.4)] text-[#88cb10] shadow-[0_0_16px_rgba(136,203,16,0.3)]"
          : "bg-white/[0.04] border-white/10 text-white/40"
      }`}
    >
      {label}
    </motion.span>
  );
}

function ResultCard({ result, src }: { result: Result; src: string | null }) {
  const avatar = (
    <div className="w-12 h-12 rounded-full overflow-hidden relative flex-shrink-0">
      {result.isBand || !src ? (
        <div className={`w-full h-full bg-gradient-to-br ${result.bandGradient ?? "from-[#88cb10] to-[#2563eb]"}`} />
      ) : (
        <Image src={src} alt={result.name} fill sizes="48px" className="object-cover" />
      )}
    </div>
  );

  const statusPill = (
    <span className="inline-flex items-center gap-1.5 bg-[rgba(136,203,16,0.12)] border border-[rgba(136,203,16,0.3)] text-[#88cb10] px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-[#88cb10] animate-pulse" />
      {result.status}
    </span>
  );

  const tagSpans = result.tags.map((tag) => {
    const matched = ACTIVE_CHIPS.has(tag);
    return (
      <span
        key={tag}
        className={`text-[11px] px-2 py-0.5 rounded-md ${
          matched ? "bg-[rgba(136,203,16,0.15)] text-[#88cb10]" : "bg-white/[0.06] text-white/45"
        }`}
      >
        {tag}
      </span>
    );
  });

  return (
    <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-5 transition-colors hover:border-white/20 hover:bg-white/[0.07]">
      {/* Mobile: avatar + name left, status + tags stacked on the right */}
      <div className="md:hidden flex items-start gap-3">
        {avatar}
        <div className="min-w-0 flex-1 pt-1">
          <div className="text-white font-semibold truncate">{result.name}</div>
          <div className="text-white/50 text-xs truncate">{result.sub}</div>
        </div>
        <div className="flex flex-col items-end gap-2 flex-shrink-0 max-w-[60%]">
          {statusPill}
          <div className="flex flex-wrap justify-end gap-1.5">{tagSpans}</div>
        </div>
      </div>

      {/* Desktop (narrow 3-col): stacked layout */}
      <div className="hidden md:block">
        <div className="flex items-center gap-3 mb-4">
          {avatar}
          <div className="min-w-0 flex-1">
            <div className="text-white font-semibold truncate">{result.name}</div>
            <div className="text-white/50 text-xs truncate">{result.sub}</div>
          </div>
        </div>
        <div className="mb-4">{statusPill}</div>
        <div className="flex flex-wrap gap-1.5">{tagSpans}</div>
      </div>
    </div>
  );
}

export function MatchShowcase({ portraitSrcs }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const chipProgress = useTransform(scrollYProgress, [0.1, 0.5], [0, 1]);

  return (
    <section
      ref={ref}
      className="relative overflow-hidden md:min-h-screen md:flex md:flex-col md:justify-center py-16 md:py-28 px-6 md:px-12 lg:px-20 bg-gradient-to-b from-[#0a0a14] to-[#1a1523]"
    >
      <GridBackground />
      <div className="relative z-10 max-w-6xl 2xl:max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#88cb10] mb-3">Pronađi svoje ljude</div>
          <h2 className="text-3xl md:text-5xl 2xl:text-6xl font-black text-white max-w-2xl 2xl:max-w-3xl mx-auto leading-tight mb-4">
            Nađi tačno{" "}
            <span className="bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">
              koga tražiš
            </span>
          </h2>
          <p className="text-white/55 max-w-lg mx-auto">
            Izaberi šta sviraš, žanr i grad — i odmah vidiš ljude i bendove iz tvog kraja koji traže baš
            tebe. Bez kopanja kroz random feed.
          </p>
        </motion.div>

        <div className="flex flex-wrap gap-2 justify-center mb-12">
          {CHIPS.map((chip, i) => (
            <Chip
              key={chip}
              label={chip}
              isActive={ACTIVE_CHIPS.has(chip)}
              progress={chipProgress}
              index={i}
              total={CHIPS.length}
            />
          ))}
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {RESULTS.map((result, i) => (
            <motion.div
              key={result.name}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.7, delay: 0.2 + i * 0.15, ease: "easeOut" }}
            >
              <ResultCard result={result} src={portraitSrcs[result.portraitId] ?? null} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
