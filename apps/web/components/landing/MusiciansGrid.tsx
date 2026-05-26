"use client";

import { motion } from "framer-motion";
import { PortraitPlaceholder } from "./PortraitPlaceholder";
import type { PortraitSrcs } from "@/lib/landing/data";

type GridMember = {
  id: number;
  name: string;
  role: string;
  city: string;
};

const MEMBERS: GridMember[] = [
  { id: 1, name: "Ana P.", role: "Vokal · Pop, R&B", city: "Beograd" },
  { id: 2, name: "Marko D.", role: "Gitara · Rock", city: "Beograd" },
  { id: 3, name: "Mila K.", role: "Bubnjevi · Punk", city: "Novi Sad" },
  { id: 4, name: "Dušan L.", role: "Bas · Funk", city: "Beograd" },
  { id: 5, name: "Lena S.", role: "Klavijature · Electronic", city: "Beograd" },
  { id: 6, name: "Nikola V.", role: "Saxofon · Jazz", city: "Novi Sad" },
  { id: 7, name: "Tara M.", role: "Violina · Indie", city: "Beograd" },
  { id: 8, name: "Stefan J.", role: "Beats · Hip-hop", city: "Beograd" },
  { id: 9, name: "Jovana R.", role: "Akustika · Folk", city: "Subotica" },
  { id: 10, name: "Filip A.", role: "Vokal · Rap", city: "Beograd" },
  { id: 11, name: "Mina C.", role: "Violončelo · Indie", city: "Beograd" },
  { id: 12, name: "Petar B.", role: "Producent · Electronic", city: "Niš" },
];

type Props = { portraitSrcs: PortraitSrcs };

export function MusiciansGrid({ portraitSrcs }: Props) {
  return (
    <section className="py-28 px-6 md:px-12 lg:px-20 bg-[#0a0a14]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="text-xs uppercase tracking-[0.3em] text-[#88cb10] mb-3">Ko je već tu</div>
          <h2 className="text-3xl md:text-5xl font-black text-white max-w-2xl mx-auto leading-tight">
            Pravi ljudi. Prava{" "}
            <em className="not-italic bg-gradient-to-r from-[#c36fef] to-[#88cb10] bg-clip-text text-transparent">
              muzika
            </em>
            .
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {MEMBERS.map((m, i) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-30px" }}
              transition={{ duration: 0.5, delay: (i % 4) * 0.05 }}
              className="group relative aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer"
            >
              <PortraitPlaceholder
                id={m.id}
                src={portraitSrcs[m.id] ?? null}
                alt={`${m.name} — ${m.role}, ${m.city}`}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a14]/95 via-[#0a0a14]/30 to-transparent opacity-80 group-hover:opacity-100 transition-opacity" />
              <div className="absolute inset-x-0 bottom-0 p-3 md:p-4">
                <div className="text-white font-semibold text-sm md:text-base">{m.name}</div>
                <div className="text-white/60 text-xs md:text-sm">{m.role}</div>
                <div className="text-[#88cb10] text-xs mt-0.5">{m.city}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
