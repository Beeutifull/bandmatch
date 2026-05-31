type Props = { className?: string };

export function AnimatedGradientBg({ className }: Props) {
  return (
    <div className={`absolute inset-0 overflow-hidden bg-gradient-to-br from-[#1a1523] via-[#2d1b4e] to-[#0e0815] ${className ?? ""}`}>
      {/* Drifting orbs */}
      <div className="orb orb-purple absolute" />
      <div className="orb orb-lime absolute" />
      <div className="orb orb-magenta absolute" />

      {/* Subtle scan lines */}
      <div className="absolute inset-0 opacity-[0.06] bg-[repeating-linear-gradient(0deg,transparent_0,transparent_2px,white_2px,white_3px)] pointer-events-none" />

      {/* Grain noise (SVG-based) */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />

      <style>{`
        @keyframes drift1 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(60px, -40px) scale(1.08); }
          66% { transform: translate(-40px, 30px) scale(0.95); }
        }
        @keyframes drift2 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-80px, -60px) scale(1.1); }
        }
        @keyframes drift3 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          25% { transform: translate(40px, 40px) scale(0.92); }
          75% { transform: translate(-30px, -50px) scale(1.06); }
        }
        @keyframes pulseFade {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 0.7; }
        }
        .orb {
          border-radius: 9999px;
          filter: blur(80px);
          will-change: transform, opacity;
        }
        .orb-purple {
          top: -10%;
          right: -8%;
          width: 60vw;
          max-width: 700px;
          height: 60vw;
          max-height: 700px;
          background: radial-gradient(circle, rgba(157,68,204,0.55) 0%, transparent 65%);
          animation: drift1 18s ease-in-out infinite, pulseFade 9s ease-in-out infinite;
        }
        .orb-lime {
          bottom: -15%;
          left: -10%;
          width: 55vw;
          max-width: 600px;
          height: 55vw;
          max-height: 600px;
          background: radial-gradient(circle, rgba(136,203,16,0.35) 0%, transparent 65%);
          animation: drift2 22s ease-in-out infinite, pulseFade 12s ease-in-out infinite 2s;
        }
        .orb-magenta {
          top: 35%;
          left: 30%;
          width: 35vw;
          max-width: 420px;
          height: 35vw;
          max-height: 420px;
          background: radial-gradient(circle, rgba(237,84,104,0.3) 0%, transparent 65%);
          animation: drift3 26s ease-in-out infinite, pulseFade 10s ease-in-out infinite 4s;
        }
        @media (prefers-reduced-motion: reduce) {
          .orb { animation: none !important; }
        }
      `}</style>
    </div>
  );
}
