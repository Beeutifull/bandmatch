"use client";

import { motion } from "framer-motion";

const STEPS = [
  {
    n: "01",
    title: "Registruj se",
    body: "Email + lozinka. 30 sekundi.",
    accent: "#88cb10",
  },
  {
    n: "02",
    title: "Napravi profil",
    body: "Instrument, žanr, grad, demo snimak.",
    accent: "#c36fef",
  },
  {
    n: "03",
    title: "Pronađi bend",
    body: "Match feed, kontaktiraj, dogovori jam.",
    accent: "#e7c021",
  },
] as const;

function Mockup1() {
  return (
    <div className="space-y-2">
      <div className="h-8 rounded-md bg-white/10 border border-white/15 px-3 flex items-center text-xs text-white/60">
        tvoj@email.com
      </div>
      <div className="h-8 rounded-md bg-white/10 border border-white/15 px-3 flex items-center text-xs text-white/60">
        ••••••••
      </div>
      <div className="h-8 rounded-md bg-[#88cb10] flex items-center justify-center text-xs font-semibold text-[#0a0a14]">
        Registruj se
      </div>
    </div>
  );
}

function Mockup2() {
  return (
    <div className="space-y-2">
      <div className="flex gap-2 flex-wrap">
        <span className="text-[10px] px-2 py-1 rounded-md bg-[rgba(195,111,239,0.2)] text-[#c36fef]">
          Gitara
        </span>
        <span className="text-[10px] px-2 py-1 rounded-md bg-[rgba(136,203,16,0.2)] text-[#88cb10]">
          Rock
        </span>
        <span className="text-[10px] px-2 py-1 rounded-md bg-[rgba(231,192,33,0.2)] text-[#e7c021]">
          Beograd
        </span>
      </div>
      <div className="h-12 rounded-md border border-white/10 bg-white/[0.04] flex items-center gap-2 px-3">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#c36fef] to-[#88cb10] flex-shrink-0" />
        <div className="text-[10px] text-white/60">demo-1.mp3 · 2:14</div>
      </div>
    </div>
  );
}

function Mockup3() {
  return (
    <div className="space-y-2">
      {[88, 76, 64].map((pct, i) => (
        <div
          key={i}
          className="h-10 rounded-md border border-white/10 bg-white/[0.04] flex items-center gap-2 px-2"
        >
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#e7c021] to-[#f59e0b] flex-shrink-0" />
          <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-[#88cb10]" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-[10px] text-[#88cb10] font-semibold">{pct}%</span>
        </div>
      ))}
    </div>
  );
}

const MOCKUPS = [Mockup1, Mockup2, Mockup3];

export function HowItWorks() {
  return (
    <section className="py-28 px-6 md:px-12 lg:px-20 bg-[#1a1523]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#c36fef] mb-3">Kako radi</div>
          <h2 className="text-3xl md:text-5xl font-black text-white max-w-2xl mx-auto leading-tight">
            Tri koraka do{" "}
            <em className="not-italic bg-gradient-to-r from-[#88cb10] to-[#e7c021] bg-clip-text text-transparent">
              prvog benda
            </em>
            .
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-10">
          {STEPS.map((step, i) => {
            const Mockup = MOCKUPS[i];
            return (
              <motion.div
                key={step.n}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.7, delay: i * 0.15 }}
                className="relative rounded-2xl bg-white/[0.03] border border-white/10 p-6 backdrop-blur"
              >
                <div
                  className="font-serif italic text-5xl font-light leading-none mb-4"
                  style={{ color: step.accent }}
                >
                  {step.n}
                </div>
                <h3 className="text-white text-xl font-bold mb-2">{step.title}</h3>
                <p className="text-white/55 text-sm mb-6">{step.body}</p>
                <div className="rounded-xl bg-[#0a0a14] border border-white/5 p-4">
                  <Mockup />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
