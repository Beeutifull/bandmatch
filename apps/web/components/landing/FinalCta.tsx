"use client";

type Props = { totalMembers: number };

export function FinalCta({ totalMembers }: Props) {
  return (
    <section className="min-h-[500px] flex items-center justify-center bg-gradient-to-b from-[#1a1523] to-[#0a0a14]">
      <div className="text-center text-white/40">
        <div className="text-xs uppercase tracking-widest">07 · Final CTA</div>
        <div className="text-sm mt-2">{totalMembers} muz total · stub</div>
      </div>
    </section>
  );
}
