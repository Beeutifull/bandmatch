import { cn } from "@/lib/utils";

interface Props {
  /** 0–100 */
  value: number;
  /** Outer diameter in px. */
  size?: number;
  /** Stroke width in px. */
  strokeWidth?: number;
  className?: string;
}

/**
 * Determinate circular progress ring. Presentational only — pass a 0–100 value.
 * The arc animates smoothly via a CSS transition on stroke-dashoffset.
 */
export function CircularProgress({ value, size = 64, strokeWidth = 5, className }: Props) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const center = size / 2;

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-muted"
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-primary transition-[stroke-dashoffset] duration-200 ease-out"
        />
      </svg>
      <span className="absolute text-sm font-semibold tabular-nums">{Math.round(clamped)}%</span>
    </div>
  );
}
