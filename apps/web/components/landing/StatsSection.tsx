"use client";

const ROW_A = [
  "Vokal", "Rock", "Gitara", "Jazz", "Bas", "Hip-hop", "Bubnjevi", "Funk",
  "Klavijature", "Indie", "Saksofon", "Electronic", "Violina", "Punk",
];

const ROW_B = [
  "Beograd", "Folk", "Novi Sad", "R&B", "Niš", "Metal", "Subotica", "Pop",
  "Truba", "Soul", "Čelo", "Blues", "DJ", "Akustika",
];

const ACCENTS = [
  "text-[#88cb10] border-[rgba(136,203,16,0.3)]",
  "text-[#c36fef] border-[rgba(195,111,239,0.3)]",
  "text-[#e7c021] border-[rgba(231,192,33,0.3)]",
];

function Pill({ label, i }: { label: string; i: number }) {
  const accent = i % 3 === 1 ? ACCENTS[Math.floor(i / 3) % ACCENTS.length] : "text-white/55 border-white/10";
  return (
    <span className={`whitespace-nowrap rounded-full border bg-white/[0.03] px-4 py-1.5 text-sm font-medium ${accent}`}>
      {label}
    </span>
  );
}

function Row({ items, dir }: { items: string[]; dir: "left" | "right" }) {
  const doubled = [...items, ...items];
  return (
    <div className="overflow-hidden stats-fade">
      <div className={`flex gap-3 w-max ${dir === "left" ? "stats-left" : "stats-right"}`}>
        {doubled.map((label, i) => (
          <Pill key={`${label}-${i}`} label={label} i={i} />
        ))}
      </div>
    </div>
  );
}

export function StatsSection() {
  return (
    <section className="py-14 md:py-20 bg-[#0a0a14] border-t border-white/5 overflow-hidden">
      <style>{`
        @keyframes statsLeft { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes statsRight { from { transform: translateX(-50%); } to { transform: translateX(0); } }
        .stats-left { animation: statsLeft 50s linear infinite; }
        .stats-right { animation: statsRight 55s linear infinite; }
        .stats-fade {
          mask-image: linear-gradient(to right, transparent, #000 12%, #000 88%, transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, #000 12%, #000 88%, transparent);
        }
        @media (prefers-reduced-motion: reduce) {
          .stats-left, .stats-right { animation: none; }
        }
      `}</style>

      <div className="text-center mb-10 px-6">
        <div className="text-xs uppercase tracking-[0.3em] text-[#88cb10] mb-3">Cela scena na jednom mestu</div>
        <p className="text-white/55 max-w-lg mx-auto">
          Svi žanrovi, svi instrumenti, iz cele Srbije — i svaki dan nas je više.
        </p>
      </div>

      <div className="space-y-3">
        <Row items={ROW_A} dir="left" />
        <Row items={ROW_B} dir="right" />
      </div>
    </section>
  );
}
