"use client";

type Props = {
  musicianCount: number;
  bandCount: number;
};

export function HeroSection({ musicianCount, bandCount }: Props) {
  return (
    <section className="min-h-[600px] flex items-center justify-center bg-gradient-to-br from-[#1a1523] via-[#2d1b4e] to-[#4a1d7a]">
      <div className="text-center text-white/40">
        <div className="text-xs uppercase tracking-widest">01 · Hero</div>
        <div className="text-sm mt-2">{musicianCount + bandCount} muzičara · stub</div>
      </div>
    </section>
  );
}
