"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

const CASES = [
  {
    title: "Tek počinješ?",
    body: "Naučio si prve akorde, hoćeš da igraš sa drugima. Pronađi početnike u svom gradu.",
    cta: "Kreni kao početnik",
    href: "/registracija?level=beginner",
    accent: "#88cb10",
    bg: "from-[rgba(136,203,16,0.08)] to-transparent",
  },
  {
    title: "Već sviraš u bendu?",
    body: "Tvojem bendu fali član. Postavi audiciju i pronađi pravog kandidata po žanru, gradu i nivou.",
    cta: "Vodi bend",
    href: "/registracija?type=band",
    accent: "#c36fef",
    bg: "from-[rgba(195,111,239,0.08)] to-transparent",
  },
  {
    title: "Tražiš nastup?",
    body: "Audicije, jam sesije, eventi. Pronađi gde tvoj bend može sledeći put da svira.",
    cta: "Vidi događaje",
    href: "/dogadjaji",
    accent: "#e7c021",
    bg: "from-[rgba(231,192,33,0.08)] to-transparent",
  },
] as const;

export function UseCases() {
  return (
    <section className="py-28 px-6 md:px-12 lg:px-20 bg-gradient-to-b from-[#0a0a14] to-[#1a1523]">
      <div className="max-w-6xl 2xl:max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#c36fef] mb-3">Gde god da si</div>
          <h2 className="text-3xl md:text-5xl 2xl:text-6xl font-black text-white max-w-2xl 2xl:max-w-3xl mx-auto leading-tight">
            BandMatch radi za{" "}
            <em className="not-italic bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">
              tvoju fazu
            </em>
            .
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-5">
          {CASES.map((c, i) => (
            <motion.div
              key={c.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className={`relative rounded-2xl p-7 border border-white/10 bg-gradient-to-br ${c.bg} backdrop-blur transition-colors`}
              style={{ borderTopColor: c.accent }}
            >
              <h3 className="text-white text-2xl font-bold mb-3">{c.title}</h3>
              <p className="text-white/55 mb-8 leading-relaxed">{c.body}</p>
              <Link
                href={c.href}
                className="inline-flex items-center gap-2 text-sm font-semibold"
                style={{ color: c.accent }}
              >
                {c.cta}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
