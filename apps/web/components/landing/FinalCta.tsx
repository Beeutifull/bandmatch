"use client";

import Image from "next/image";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

type Props = { faces: string[] };

const FOOTER_LINKS = [
  { label: "Pretraži muzičare", href: "/pretraga" },
  { label: "Za škole", href: "/za-skole" },
  { label: "O nama", href: "/o-platformi" },
  { label: "Kontakt", href: "/kontakt" },
  { label: "Privatnost", href: "/privatnost" },
  { label: "Pravila", href: "/pravila" },
];

function GlitchText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={`cta-glitch ${className ?? ""}`} data-text={text}>
      {text}
    </span>
  );
}

export function FinalCta({ faces }: Props) {
  const btnRef = useRef<HTMLAnchorElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 18 });
  const sy = useSpring(y, { stiffness: 200, damping: 18 });

  const onMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.25);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.25);
  };

  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  const wall = faces.slice(0, 8);

  return (
    <section className="relative isolate overflow-hidden pt-32 pb-12 px-6 md:px-12 lg:px-20">
      <style>{`
        .cta-glitch { position: relative; display: inline-block; }
        .cta-glitch::before, .cta-glitch::after {
          content: attr(data-text);
          position: absolute; top: 0; left: 0;
          pointer-events: none; opacity: 0; mix-blend-mode: screen;
        }
        .cta-glitch::before { color: #22d3ee; -webkit-text-fill-color: #22d3ee; animation: ctaGlitchA 3s linear infinite; }
        .cta-glitch::after  { color: #ec4899; -webkit-text-fill-color: #ec4899; animation: ctaGlitchB 3s linear infinite; }
        @keyframes ctaGlitchA {
          0%,89%,100% { opacity:0; transform: translate(0,0); clip-path: inset(0 0 0 0); }
          90% { opacity:.85; transform: translate(-3px,-1px); clip-path: inset(0 0 62% 0); }
          92% { opacity:.85; transform: translate(2px,1px); clip-path: inset(45% 0 30% 0); }
          94% { opacity:.85; transform: translate(-2px,0); clip-path: inset(72% 0 6% 0); }
          96% { opacity:0; }
        }
        @keyframes ctaGlitchB {
          0%,89%,100% { opacity:0; transform: translate(0,0); clip-path: inset(0 0 0 0); }
          91% { opacity:.8; transform: translate(3px,1px); clip-path: inset(15% 0 55% 0); }
          93% { opacity:.8; transform: translate(-3px,-1px); clip-path: inset(55% 0 20% 0); }
          95% { opacity:.8; transform: translate(2px,2px); clip-path: inset(30% 0 45% 0); }
          97% { opacity:0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .cta-glitch::before, .cta-glitch::after { animation: none !important; opacity: 0; }
        }
      `}</style>
      <div aria-hidden className="absolute inset-0 -z-10">
        {wall.length > 0 && (
          <div
            className="absolute inset-x-0 top-0 h-[80%] grid grid-cols-4 scale-105"
            style={{
              maskImage: "linear-gradient(to bottom, transparent, #000 16%, #000 74%, transparent 92%)",
              WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 16%, #000 74%, transparent 92%)",
              filter: "blur(4px) saturate(0.5) brightness(0.62)",
            }}
          >
            {wall.map((src, i) => (
              <div key={i} className="relative">
                <Image src={src} alt="" fill sizes="25vw" className="object-cover" />
              </div>
            ))}
          </div>
        )}
        {/* Unify + dim the wall into atmosphere, not a gallery */}
        <div className="absolute inset-0 bg-[#0a0a14]/45" />
        {/* Dark center vignette so the message has clean contrast */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_42%,rgba(8,8,16,0.92),transparent_78%)]" />
        {/* Subtle accent glow up top */}
        <div className="absolute left-1/2 top-[14%] -translate-x-1/2 w-[60%] h-[40%] bg-[radial-gradient(circle,rgba(195,111,239,0.16),transparent_70%)]" />
        {/* Color bridge from the previous section so the transition is seamless */}
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#1a1523] to-transparent" />
        {/* Fade the wall to solid dark before the footer so its border sits on clean background */}
        <div className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-[#0a0a14] via-[#0a0a14] to-transparent" />
      </div>

      <div className="max-w-3xl mx-auto text-center relative z-10">
        <div className="inline-flex items-center gap-2 bg-white/[0.06] border border-white/10 text-white/70 px-4 py-1.5 rounded-full text-sm font-medium mb-8 backdrop-blur">
          <span className="w-2 h-2 rounded-full bg-[#88cb10] animate-pulse" />
          Pridruži se sceni
        </div>

        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
          className="text-4xl md:text-6xl lg:text-7xl 2xl:text-8xl font-black text-white leading-[1.05] mb-6"
        >
          Spreman da{" "}
          <span className="whitespace-nowrap">
            <GlitchText
              text="zasviraš"
              className="bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent"
            />
            ?
          </span>
        </motion.h2>
        <p className="text-white/60 text-lg mb-10 max-w-md mx-auto">
          Tvoja scena te već čeka. Napravi profil i pronađi svoje ljude — ti si sledeći.
        </p>

        <motion.div style={{ x: sx, y: sy }} className="inline-block">
          <Link
            ref={btnRef}
            href="/registracija"
            onMouseMove={onMove}
            onMouseLeave={onLeave}
            className="inline-flex items-center gap-3 bg-[#88cb10] text-[#0c0a10] px-9 py-4 rounded-2xl text-lg font-bold transition-shadow hover:shadow-[0_12px_50px_rgba(136,203,16,0.55)]"
          >
            Registruj se besplatno
            <ArrowRight className="h-5 w-5" />
          </Link>
        </motion.div>

        <p className="mt-6 text-white/35 text-sm">Bez kreditne kartice · 30 sekundi</p>
      </div>

      <footer className="relative z-10 mt-28">
        <div className="-mx-6 md:-mx-12 lg:-mx-20 border-t border-white/10" />

        <div className="max-w-6xl mx-auto pt-10 flex flex-col md:flex-row md:items-start md:justify-between gap-10">
          <div className="max-w-xs">
            <div className="text-2xl font-black text-white">
              Band<span className="text-[#88cb10]">Match</span>
            </div>
            <p className="text-white/45 text-sm mt-3 leading-relaxed">
              Pronađi muzičare, napravi bend, zasviraj. Prva platforma za povezivanje muzičara u Srbiji.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-12 gap-y-3 text-sm">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="text-white/55 hover:text-white transition-colors">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="-mx-6 md:-mx-12 lg:-mx-20 mt-10 border-t border-white/5" />
        <div className="max-w-6xl mx-auto pt-6 text-xs text-white/35">
          © {new Date().getFullYear()} BandMatch. Sva prava zadržana.
        </div>
      </footer>
    </section>
  );
}
