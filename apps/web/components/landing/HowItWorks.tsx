"use client";

import Image from "next/image";
import { motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { CountUp } from "./CountUp";

const STEPS = [
  {
    n: "01",
    title: "Registruj se",
    body: "Email i lozinka — i to je to. Nalog ti je spreman za 30 sekundi, bez kartice.",
    gradient: "from-[#ed5468] to-[#c36fef]",
    glow: "hover:shadow-[0_16px_55px_-12px_rgba(195,111,239,0.5)]",
    tint: "rgba(195,111,239,0.14)",
  },
  {
    n: "02",
    title: "Napravi profil",
    body: "Dodaj instrument, žanr, grad i okači demo snimak. Što više kažeš o sebi, bolji match.",
    gradient: "from-[#e7c021] to-[#ed5468]",
    glow: "hover:shadow-[0_16px_55px_-12px_rgba(231,192,33,0.45)]",
    tint: "rgba(231,192,33,0.13)",
  },
  {
    n: "03",
    title: "Pronađi bend",
    body: "Algoritam ti svaki dan nađe ljude i bendove koji ti pašu. Kontaktiraj i dogovori probu.",
    gradient: "from-[#88cb10] to-[#2563eb]",
    glow: "hover:shadow-[0_16px_55px_-12px_rgba(136,203,16,0.45)]",
    tint: "rgba(136,203,16,0.13)",
  },
] as const;

function Typewriter({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) clearInterval(id);
    }, 70);
    return () => clearInterval(id);
  }, [inView, text]);

  return (
    <span ref={ref} className="whitespace-nowrap">
      {text.slice(0, count)}
      <span className="inline-block w-[2px] h-[11px] bg-[#88cb10] ml-[1px] align-middle animate-pulse" />
    </span>
  );
}

function MockupRegister() {
  return (
    <div className="space-y-2">
      <div className="h-8 rounded-md bg-white/10 border border-white/15 px-3 flex items-center text-xs text-white/70">
        <Typewriter text="tvoj@email.com" />
      </div>
      <div className="h-8 rounded-md bg-white/10 border border-white/15 px-3 flex items-center text-xs text-white/50 tracking-[0.2em]">
        ••••••••
      </div>
      <div className="hiw-pulse h-8 rounded-md bg-[#88cb10] flex items-center justify-center text-xs font-semibold text-[#0a0a14]">
        Registruj se
      </div>
    </div>
  );
}

const PROFILE_TAGS = [
  { label: "Gitara", cls: "bg-[rgba(195,111,239,0.2)] text-[#c36fef]" },
  { label: "Rock", cls: "bg-[rgba(136,203,16,0.2)] text-[#88cb10]" },
  { label: "Beograd", cls: "bg-[rgba(231,192,33,0.2)] text-[#e7c021]" },
];

function MockupProfile() {
  return (
    <div className="space-y-2">
      <motion.div
        className="flex gap-2 flex-wrap"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-40px" }}
        variants={{ show: { transition: { staggerChildren: 0.14, delayChildren: 0.2 } } }}
      >
        {PROFILE_TAGS.map((t) => (
          <motion.span
            key={t.label}
            variants={{ hidden: { opacity: 0, scale: 0.5, y: 6 }, show: { opacity: 1, scale: 1, y: 0 } }}
            transition={{ type: "spring", stiffness: 420, damping: 16 }}
            className={`text-[10px] px-2 py-1 rounded-md ${t.cls}`}
          >
            {t.label}
          </motion.span>
        ))}
      </motion.div>
      <div className="h-12 rounded-md border border-white/10 bg-white/[0.04] flex items-center gap-2.5 px-3">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#c36fef] to-[#88cb10] flex-shrink-0" />
        <div className="flex items-end gap-[2px] h-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <span
              key={i}
              className="hiw-eq w-[2px] rounded-full bg-[#88cb10]/80"
              style={{ animationDelay: `${i * 0.09}s` }}
            />
          ))}
        </div>
        <div className="text-[10px] text-white/55 ml-auto">demo-1.mp3 · 2:14</div>
      </div>
    </div>
  );
}

const MATCH_ROWS = [
  { id: 1, pct: 88, grad: "from-[#ed5468] to-[#c36fef]" },
  { id: 2, pct: 76, grad: "from-[#059669] to-[#88cb10]" },
  { id: 3, pct: 64, grad: "from-[#f59e0b] to-[#ed5468]" },
];

function MockupMatch({ faces }: { faces: (string | null)[] }) {
  return (
    <div className="space-y-2">
      {MATCH_ROWS.map((row, i) => {
        const src = faces[i] ?? null;
        return (
          <div
            key={row.id}
            className="h-10 rounded-md border border-white/10 bg-white/[0.04] flex items-center gap-2 px-2"
          >
            <div className="w-6 h-6 rounded-full overflow-hidden relative flex-shrink-0">
              {src ? (
                <Image src={src} alt="" fill sizes="24px" className="object-cover" />
              ) : (
                <div className={`w-full h-full bg-gradient-to-br ${row.grad}`} />
              )}
            </div>
            <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-[#88cb10] rounded-full"
                initial={{ width: 0 }}
                whileInView={{ width: `${row.pct}%` }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 1, delay: 0.25 + i * 0.15, ease: "easeOut" }}
              />
            </div>
            <span className="text-[10px] text-[#88cb10] font-semibold w-8 text-right tabular-nums">
              <CountUp to={row.pct} duration={1.2} />%
            </span>
          </div>
        );
      })}
    </div>
  );
}

type Props = { faces: (string | null)[] };

export function HowItWorks({ faces }: Props) {
  return (
    <section className="relative overflow-hidden py-28 px-6 md:px-12 lg:px-20 bg-[#1a1523]">
      <style>{`
        @keyframes hiwPulse {
          0%, 100% { box-shadow: 0 0 0 rgba(136,203,16,0); }
          50% { box-shadow: 0 0 22px rgba(136,203,16,0.5); }
        }
        .hiw-pulse { animation: hiwPulse 2.4s ease-in-out infinite; }
        @keyframes hiwEq { 0% { height: 4px; } 100% { height: 16px; } }
        .hiw-eq { height: 5px; animation: hiwEq 0.85s ease-in-out infinite alternate; }
        @media (prefers-reduced-motion: reduce) {
          .hiw-pulse, .hiw-eq { animation: none !important; }
        }
      `}</style>

      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-[4%] top-[40%] w-[40%] h-[62%] bg-[radial-gradient(circle,rgba(195,111,239,0.24),transparent_70%)]" />
        <div className="absolute left-1/2 -translate-x-1/2 top-[38%] w-[40%] h-[62%] bg-[radial-gradient(circle,rgba(231,192,33,0.2),transparent_70%)]" />
        <div className="absolute right-[4%] top-[40%] w-[40%] h-[62%] bg-[radial-gradient(circle,rgba(136,203,16,0.22),transparent_70%)]" />
      </div>

      <div className="relative z-10 max-w-6xl 2xl:max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#c36fef] mb-3">Kako radi</div>
          <h2 className="text-3xl md:text-5xl 2xl:text-6xl font-black text-white max-w-2xl 2xl:max-w-3xl mx-auto leading-tight">
            Tri koraka do{" "}
            <em className="not-italic bg-gradient-to-r from-[#88cb10] to-[#e7c021] bg-clip-text text-transparent">
              prvog benda
            </em>
            .
          </h2>
          <p className="text-white/55 max-w-xl 2xl:max-w-2xl mx-auto mt-5 text-base md:text-lg 2xl:text-xl leading-relaxed">
            Bez komplikacija. Napraviš profil, algoritam ti nađe prave ljude, a ti samo dogovoriš prvu probu.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.n}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -6 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay: i * 0.15 }}
              className={`group rounded-2xl bg-gradient-to-br ${step.gradient} p-[1.5px] transition-shadow duration-300 ${step.glow}`}
            >
              <div
                className="h-full rounded-[15px] p-6"
                style={{ background: `linear-gradient(135deg, ${step.tint}, transparent 55%), #191322` }}
              >
                <div className="flex md:block items-center md:items-start gap-4 mb-6">
                  <div
                    className={`shrink-0 text-8xl md:text-6xl font-black tracking-tight tabular-nums leading-none mb-0 md:mb-4 bg-gradient-to-br ${step.gradient} bg-clip-text text-transparent`}
                  >
                    {step.n}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-white text-xl font-bold mb-2">{step.title}</h3>
                    <p className="text-white/55 text-sm leading-relaxed">{step.body}</p>
                  </div>
                </div>
                <div className="rounded-xl bg-[#0a0a14] border border-white/5 p-4">
                  {i === 0 ? <MockupRegister /> : i === 1 ? <MockupProfile /> : <MockupMatch faces={faces} />}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
