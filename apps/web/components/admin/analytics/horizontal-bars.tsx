import { EmptyState, formatPercent, HoverTip, numberFormat } from "./primitives";

export type BarRow = { key: string; label: string; value: number };

/**
 * Horizontalni stubići jedne serije (jedna boja). Vrednost stoji na kraju
 * stubića, van njega, pa se nikad ne seče. `base` je osnova za procenat
 * (npr. broj registrovanih u levku); bez nje se procenat ne prikazuje.
 */
export function HorizontalBars({
  rows,
  base,
  ariaLabel,
}: {
  rows: BarRow[];
  base?: number;
  ariaLabel: string;
}) {
  const max = Math.max(base ?? 0, ...rows.map((r) => r.value));
  if (rows.length === 0 || max === 0) return <EmptyState>Još nema podataka.</EmptyState>;

  return (
    <ul className="space-y-3" aria-label={ariaLabel}>
      {rows.map((r) => {
        const share = r.value / max;
        const pct = base !== undefined ? formatPercent(r.value, base) : null;
        return (
          // biome-ignore lint/a11y/noNoninteractiveTabindex: fokus otvara tooltip za korisnike tastature
          <li key={r.key} tabIndex={0} className="group relative outline-none">
            <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
              <span className="text-foreground">{r.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <div
                className="h-4 min-w-[2px] rounded-r-[4px] bg-viz-1"
                style={{ width: `calc((100% - 6rem) * ${share})` }}
              />
              <span className="whitespace-nowrap text-sm tabular-nums text-foreground">
                {numberFormat.format(r.value)}
                {pct && <span className="ml-1 text-muted-foreground">· {pct}</span>}
              </span>
            </div>
            <HoverTip className="left-0 top-full mt-1">
              {r.label}: {numberFormat.format(r.value)}
              {pct && ` (${pct} registrovanih)`}
            </HoverTip>
          </li>
        );
      })}
    </ul>
  );
}
