import type { SupplyDemandRow } from "@/lib/admin-analytics";
import { EmptyState, HoverTip, numberFormat } from "./primitives";

/**
 * Ponuda i potražnja po instrumentu: dve serije (dve validirane boje) sa
 * legendom, vrednost na kraju svakog stubića i tekstualna napomena kad
 * bendovi traže više muzičara nego što ih ima. Identitet nikad ne zavisi
 * samo od boje: legenda + redosled (potražnja gore, ponuda dole) + tooltip.
 */
export function SupplyDemandChart({ rows }: { rows: SupplyDemandRow[] }) {
  if (rows.length === 0) {
    return <EmptyState>Za ovaj grad još nema muzičara ni otvorenih mesta u bendovima.</EmptyState>;
  }
  const max = Math.max(...rows.flatMap((r) => [r.demand, r.supply]), 1);

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-viz-1" aria-hidden />
          Bendovi traže
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-viz-2" aria-hidden />
          Muzičara ima
        </span>
      </div>

      <ul className="space-y-3" aria-label="Ponuda i potražnja po instrumentu">
        {rows.map((r) => {
          const gap = r.demand - r.supply;
          return (
            <li
              key={r.instrument}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: fokus otvara tooltip za korisnike tastature
              tabIndex={0}
              className="group relative grid gap-x-4 gap-y-1 outline-none sm:grid-cols-[9rem_1fr_10rem] sm:items-center"
            >
              <span className="text-sm text-foreground">{r.instrument}</span>
              <div className="space-y-[2px]">
                <Bar value={r.demand} max={max} className="bg-viz-1" />
                <Bar value={r.supply} max={max} className="bg-viz-2" />
              </div>
              <span className="whitespace-nowrap text-xs text-muted-foreground sm:text-right">
                {gap > 0 && (
                  <span className="font-medium text-foreground">
                    Nedostaje {numberFormat.format(gap)}
                  </span>
                )}
                {gap > 0 && r.urgentDemand > 0 && " · "}
                {r.urgentDemand > 0 && `hitno: ${numberFormat.format(r.urgentDemand)}`}
              </span>
              <HoverTip className="left-0 top-full mt-1">
                {r.instrument}: bendovi traže {r.demand}
                {r.urgentDemand > 0 && ` (${r.urgentDemand} hitno)`}, muzičara ima {r.supply}
              </HoverTip>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Bar({ value, max, className }: { value: number; max: number; className: string }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`h-2.5 rounded-r-[4px] ${value > 0 ? className : "w-0"}`}
        style={{ width: `calc((100% - 3rem) * ${value / max})` }}
      />
      {/* Nula se ne ispisuje: prazan stubić + tooltip je dovoljan, a nule prave šum. */}
      {value > 0 && <span className="text-xs tabular-nums text-muted-foreground">{value}</span>}
    </div>
  );
}
