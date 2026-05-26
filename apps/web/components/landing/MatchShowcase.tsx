"use client";

import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useRef } from "react";
import { MatchCard } from "./MatchCard";
import type { PortraitSrcs } from "@/lib/landing/data";

const CHIPS = ["Rock", "Beograd", "Gitara", "Pop", "Jazz", "Novi Sad", "Vokal", "Jam"];
const ACTIVE_CHIPS = new Set(["Rock", "Beograd", "Gitara"]);

const DEMO_CARDS = [
  { portraitId: 5, name: "Lena S.", role: "Klavijature · Synth", city: "Beograd", matchPct: 93 },
  { portraitId: 2, name: "Marko D.", role: "Gitara · Rock", city: "Beograd", matchPct: 86 },
  { portraitId: 8, name: "Stefan J.", role: "Beats · Hip-hop", city: "Beograd", matchPct: 78 },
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

export function MatchShowcase({ portraitSrcs }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const chipProgress = useTransform(scrollYProgress, [0.1, 0.5], [0, 1]);

  return (
    <section ref={ref} className="py-28 px-6 md:px-12 lg:px-20 bg-gradient-to-b from-[#0a0a14] to-[#1a1523]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#88cb10] mb-3">
            Match algoritam
          </div>
          <h2 className="text-3xl md:text-5xl font-black text-white max-w-2xl mx-auto leading-tight mb-4">
            Algoritam koji zna{" "}
            <span className="bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">
              šta tražiš
            </span>
          </h2>
          <p className="text-white/55 max-w-lg mx-auto">
            Match po žanru × instrumentu × gradu × nivou iskustva. Evo kako izgleda kad ti se naredjaju
            rezultati.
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
          {DEMO_CARDS.map((card, i) => (
            <motion.div
              key={card.name}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.7, delay: 0.2 + i * 0.15, ease: "easeOut" }}
            >
              <MatchCard {...card} portraitSrc={portraitSrcs[card.portraitId] ?? null} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
