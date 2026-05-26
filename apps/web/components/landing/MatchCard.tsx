import { PortraitPlaceholder } from "./PortraitPlaceholder";

export type MatchCardData = {
  portraitId: number;
  name: string;
  role: string;
  city?: string;
  matchPct?: number;
  badge?: { label: string; tone?: "lime" | "violet" | "warm" };
};

type Props = MatchCardData & {
  portraitSrc: string | null;
  className?: string;
};

const BADGE_TONE = {
  lime: "bg-[rgba(136,203,16,0.2)] text-[#88cb10]",
  violet: "bg-[rgba(195,111,239,0.2)] text-[#c36fef]",
  warm: "bg-[rgba(231,192,33,0.2)] text-[#e7c021]",
} as const;

export function MatchCard({
  portraitId,
  portraitSrc,
  name,
  role,
  city,
  matchPct,
  badge,
  className,
}: Props) {
  const tone = badge?.tone ?? "lime";
  const toneClass = BADGE_TONE[tone];

  return (
    <div className={`bg-white/[0.07] backdrop-blur-xl border border-white/10 rounded-2xl p-4 ${className ?? ""}`}>
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-full overflow-hidden relative flex-shrink-0">
          <PortraitPlaceholder
            id={portraitId}
            src={portraitSrc}
            alt={name}
            className="absolute inset-0 w-full h-full object-cover"
            sizes="40px"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-white text-sm font-semibold truncate">{name}</div>
          <div className="text-white/50 text-xs truncate">
            {role}
            {city ? ` · ${city}` : ""}
          </div>
        </div>
      </div>
      {(matchPct !== undefined || badge) && (
        <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-md ${toneClass}`}>
          {matchPct !== undefined ? `${matchPct}% match` : badge?.label}
        </span>
      )}
    </div>
  );
}
