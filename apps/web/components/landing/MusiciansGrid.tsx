"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import type { PortraitMedia } from "@/lib/landing/data";

type GridMember = {
  id: number;
  name: string;
  role: string;
  city: string;
  /** Tailwind from-/to- pair used for the gradient border and gradient fallback. */
  gradient: string;
};

// 8 musicians, 5 women + 3 men, mixed across the grid so genders aren't clustered.
const MEMBERS: GridMember[] = [
  {
    id: 1,
    name: "Ana P.",
    role: "Vokal · Pop, R&B",
    city: "Beograd",
    gradient: "from-[#2563eb] to-[#7c3aed]",
  },
  {
    id: 2,
    name: "Marko D.",
    role: "Gitara · Rock",
    city: "Beograd",
    gradient: "from-[#059669] to-[#88cb10]",
  },
  {
    id: 3,
    name: "Lena S.",
    role: "Klavijature · Electronic",
    city: "Beograd",
    gradient: "from-[#f59e0b] to-[#ed5468]",
  },
  {
    id: 4,
    name: "Nikola V.",
    role: "Saxofon · Jazz",
    city: "Novi Sad",
    gradient: "from-[#88cb10] to-[#2563eb]",
  },
  {
    id: 6,
    name: "Jovana R.",
    role: "Akustika · Folk",
    city: "Subotica",
    gradient: "from-[#e7c021] to-[#f59e0b]",
  },
  {
    id: 5,
    name: "Mila K.",
    role: "Bubnjevi · Punk",
    city: "Novi Sad",
    gradient: "from-[#ed5468] to-[#c36fef]",
  },
  {
    id: 7,
    name: "Stefan J.",
    role: "Bas · Funk",
    city: "Beograd",
    gradient: "from-[#e7c021] to-[#ed5468]",
  },
  {
    id: 8,
    name: "Tara M.",
    role: "Violina · Indie",
    city: "Beograd",
    gradient: "from-[#c36fef] to-[#88cb10]",
  },
];

type Props = { media: PortraitMedia };

function PortraitMediaSlot({
  member,
  video,
  image,
}: {
  member: GridMember;
  video: string | null;
  image: string | null;
}) {
  const alt = `${member.name} — ${member.role}, ${member.city}`;
  const cls =
    "absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105";

  if (video) {
    return <LazyPortraitVideo alt={alt} video={video} image={image} className={cls} />;
  }

  if (image) {
    return (
      <Image src={image} alt={alt} fill sizes="(max-width: 768px) 50vw, 25vw" className={cls} />
    );
  }

  return (
    <div aria-label={alt} role="img" className={`bg-gradient-to-br ${member.gradient} ${cls}`} />
  );
}

export function MusiciansGrid({ media }: Props) {
  return (
    <section className="py-28 px-6 md:px-12 lg:px-20 bg-[#0a0a14]">
      <div className="max-w-6xl 2xl:max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#88cb10] mb-3">Ko je već tu</div>
          <h2 className="text-3xl md:text-5xl 2xl:text-6xl font-black text-white max-w-2xl 2xl:max-w-3xl mx-auto leading-tight">
            Pravi ljudi. Prava{" "}
            <em className="not-italic bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">
              muzika
            </em>
            .
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {MEMBERS.map((m, i) => {
            const slot = media[m.id] ?? { image: null, video: null };
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{ duration: 0.5, delay: (i % 4) * 0.05 }}
                className={`group relative aspect-[3/4] rounded-2xl bg-gradient-to-br ${m.gradient} p-[2px] transition-shadow hover:shadow-[0_8px_40px_-8px_rgba(195,111,239,0.45)]`}
              >
                <div className="relative w-full h-full rounded-[14px] overflow-hidden bg-[#0a0a14]">
                  <PortraitMediaSlot member={m} video={slot.video} image={slot.image} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a14]/95 via-[#0a0a14]/30 to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute inset-x-0 bottom-0 p-3 md:p-4">
                    <div className="text-white font-semibold text-sm md:text-base">{m.name}</div>
                    <div className="text-white/60 text-xs md:text-sm">{m.role}</div>
                    <div className="text-[#88cb10] text-xs mt-0.5">{m.city}</div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * Portretni video se preuzima i pušta tek kad uđe u vidno polje, a pauzira se
 * kad izađe. Sa `autoPlay` su sva četiri videa (oko 2 MB) kretala odmah, i na
 * telefonu, iako je mreža portreta niže na stranici.
 */
function LazyPortraitVideo({
  alt,
  video,
  image,
  className,
}: {
  alt: string;
  video: string;
  image: string | null;
  className: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      aria-label={alt}
      loop
      muted
      playsInline
      preload="none"
      poster={image ?? undefined}
      className={className}
    >
      <source src={video} type={video.endsWith(".webm") ? "video/webm" : "video/mp4"} />
    </video>
  );
}
