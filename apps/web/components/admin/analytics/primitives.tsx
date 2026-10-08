import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Zajednički delovi admin analitike. Pravila za grafikone (dataviz skill):
// tanke oznake (<= 24px), zaobljen kraj 4px, tanke pune linije mreže,
// tekst uvek u text tokenima (nikad u boji serije), vrednosti selektivno.

const glass =
  "rounded-xl border border-border bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl";

export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className={cn(glass, "p-4")}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function AnalyticsSection({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn(glass, "p-5", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Mali tooltip koji se pojavljuje na hover i na fokus tastaturom (bez JS-a). */
export function HoverTip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      role="tooltip"
      className={cn(
        "pointer-events-none absolute z-20 hidden whitespace-nowrap rounded-md border border-border bg-card px-2 py-1 text-xs text-card-foreground shadow-md group-hover:block group-focus-visible:block",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;
}

export function formatPercent(part: number, whole: number): string {
  if (whole === 0) return "0%";
  return `${Math.round((part / whole) * 100)}%`;
}

export const numberFormat = new Intl.NumberFormat("sr-Latn-RS");
