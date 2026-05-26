"use client";

import { motion } from "framer-motion";
import { CountUp } from "./CountUp";
import type { LandingStats } from "@/lib/landing/data";

type Props = { stats: LandingStats };

const ITEMS: Array<{ key: keyof LandingStats; label: string }> = [
  { key: "musicianCount", label: "Muzičara" },
  { key: "bandCount", label: "Bendova" },
  { key: "cityCount", label: "Gradova" },
];

export function StatsSection({ stats }: Props) {
  return (
    <section className="py-20 px-6 md:px-12 lg:px-20 bg-[#0a0a14] border-y border-white/5">
      <div className="max-w-6xl mx-auto grid grid-cols-3 gap-6 md:gap-12">
        {ITEMS.map((item, i) => (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, delay: i * 0.1 }}
            className="text-center"
          >
            <div className="text-5xl md:text-7xl font-black bg-gradient-to-br from-[#88cb10] to-[#c36fef] bg-clip-text text-transparent leading-none">
              <CountUp to={stats[item.key]} />
            </div>
            <div className="mt-3 text-xs md:text-sm uppercase tracking-[0.2em] text-white/45">
              {item.label}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
