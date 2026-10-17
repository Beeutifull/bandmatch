/** BandMatch znak (isti kao u gornjoj traci). `id` mora biti jedinstven na stranici. */
export function BrandMark({ id, className = "h-7 w-7" }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden>
      <rect width="28" height="28" rx="7" fill={`url(#${id})`} />
      <path
        d="M9 20V13l5-3.5 5 3.5v7"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="15" r="2.5" stroke="white" strokeWidth="1.8" />
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="28" y2="28">
          <stop stopColor="#9d44cc" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
    </svg>
  );
}
