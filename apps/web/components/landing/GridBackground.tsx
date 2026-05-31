type Props = {
  className?: string;
  /** Square cell size in px. */
  size?: number;
  /** Line opacity 0..1. */
  opacity?: number;
};

/**
 * Subtle square grid for dark sections. Lines fade out toward the edges via a
 * radial mask so it reads as texture/structure, not graph paper. Purely
 * decorative — pointer-events disabled, sits behind content.
 */
export function GridBackground({ className, size = 48, opacity = 0.05 }: Props) {
  const line = `rgba(255,255,255,${opacity})`;
  const mask = "radial-gradient(ellipse 75% 60% at 50% 45%, #000 25%, transparent 80%)";
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 ${className ?? ""}`}
      style={{
        backgroundImage: `linear-gradient(to right, ${line} 1px, transparent 1px), linear-gradient(to bottom, ${line} 1px, transparent 1px)`,
        backgroundSize: `${size}px ${size}px`,
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    />
  );
}
