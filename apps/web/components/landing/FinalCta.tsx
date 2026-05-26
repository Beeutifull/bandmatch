"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { VideoBackground } from "./VideoBackground";

type Props = { totalMembers: number };

export function FinalCta({ totalMembers }: Props) {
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

  return (
    <section className="relative overflow-hidden py-32 px-6 md:px-12 lg:px-20">
      <div className="absolute inset-0 -z-10">
        <VideoBackground
          src="/landing/cta-loop.mp4"
          poster="/landing/cta-poster.jpg"
          className="absolute inset-0 w-full h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1a1523]/85 via-[#2d1b4e]/80 to-[#0a0a14]" />
      </div>

      <div className="max-w-3xl mx-auto text-center relative">
        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
          className="text-4xl md:text-6xl lg:text-7xl font-black text-white leading-[1.05] mb-6"
        >
          Spreman da{" "}
          <span className="bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">
            zasviraš
          </span>
          ?
        </motion.h2>
        <p className="text-white/55 text-lg mb-10">
          {totalMembers} muzičara već svira. Ti si sledeći.
        </p>

        <motion.div style={{ x: sx, y: sy }} className="inline-block">
          <Link
            ref={btnRef}
            href="/registracija"
            onMouseMove={onMove}
            onMouseLeave={onLeave}
            className="inline-flex items-center gap-3 bg-[#88cb10] text-[#0c0a10] px-9 py-4 rounded-2xl text-lg font-bold transition-shadow hover:shadow-[0_12px_40px_rgba(136,203,16,0.5)]"
          >
            Registruj se besplatno
            <ArrowRight className="h-5 w-5" />
          </Link>
        </motion.div>

        <p className="mt-6 text-white/35 text-sm">Bez kreditne kartice. 30 sekundi.</p>
      </div>

      <footer className="mt-24 pt-10 border-t border-white/5 max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-sm text-white/40">
        <div>BandMatch · {new Date().getFullYear()}</div>
        <nav className="flex gap-6">
          <Link href="/o-platformi" className="hover:text-white/70">
            O nama
          </Link>
          <Link href="/kontakt" className="hover:text-white/70">
            Kontakt
          </Link>
          <Link href="/privatnost" className="hover:text-white/70">
            Privatnost
          </Link>
          <Link href="/pravila" className="hover:text-white/70">
            Pravila
          </Link>
        </nav>
      </footer>
    </section>
  );
}
