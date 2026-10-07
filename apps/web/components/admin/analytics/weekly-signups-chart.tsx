import type { WeeklySignup } from "@/lib/admin-analytics";
import { EmptyState, HoverTip, numberFormat } from "./primitives";

function formatWeek(d: Date): string {
  // Postgres vraća početak nedelje u UTC; prikazujemo dan.mesec.
  return `${d.getUTCDate()}.${d.getUTCMonth() + 1}.`;
}

/** Zaokruži maksimum ose na čist broj (5, 10, 20, 50, 100...). */
function niceMax(value: number): number {
  if (value <= 5) return 5;
  const pow = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 5, 10]) {
    if (step * pow >= value) return step * pow;
  }
  return 10 * pow;
}

/**
 * Registracije po nedelji: stubići jedne serije, jedna boja.
 * Direktno je označena samo poslednja nedelja; ostalo nosi osa i tooltip,
 * a tabela ispod nosi sve vrednosti.
 */
export function WeeklySignupsChart({ data }: { data: WeeklySignup[] }) {
  const total = data.reduce((sum, w) => sum + w.count, 0);
  if (data.length === 0 || total === 0) {
    return <EmptyState>Nema registracija u ovom periodu.</EmptyState>;
  }
  const top = niceMax(Math.max(...data.map((w) => w.count)));
  const ticks = [top, top / 2, 0];
  const last = data.length - 1;

  return (
    <div>
      <div className="flex gap-2">
        {/* Y osa */}
        <div className="relative h-44 w-8 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${(1 - t / top) * 100}%` }}
            >
              {numberFormat.format(t)}
            </span>
          ))}
        </div>

        <div className="relative h-44 flex-1">
          {/* Linije mreže: tanke, pune, jedan korak od površine */}
          {ticks.map((t) => (
            <div
              key={t}
              className="absolute inset-x-0 border-t border-border"
              style={{ top: `${(1 - t / top) * 100}%` }}
            />
          ))}

          <ul className="absolute inset-0 flex items-end" aria-label="Registracije po nedelji">
            {data.map((w, i) => (
              <li
                key={w.weekStart.toISOString()}
                // biome-ignore lint/a11y/noNoninteractiveTabindex: fokus otvara tooltip za korisnike tastature
                tabIndex={0}
                className="group relative flex h-full flex-1 items-end justify-center px-px outline-none"
                aria-label={`Nedelja od ${formatWeek(w.weekStart)}: ${w.count} registracija`}
              >
                <div
                  className="w-full max-w-6 rounded-t-[4px] bg-viz-1 transition-opacity group-hover:opacity-80"
                  style={{ height: `${(w.count / top) * 100}%`, minHeight: w.count > 0 ? 2 : 0 }}
                />
                {i === last && (
                  <span
                    className="absolute -translate-y-1 text-xs font-medium tabular-nums text-foreground"
                    style={{ bottom: `${(w.count / top) * 100}%` }}
                  >
                    {w.count}
                  </span>
                )}
                <HoverTip className="bottom-full left-1/2 mb-1 -translate-x-1/2">
                  Nedelja od {formatWeek(w.weekStart)}: {w.count}
                </HoverTip>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* X osa: svaka druga nedelja, da se oznake ne sudaraju */}
      <div className="ml-10 mt-1.5 flex text-[11px] tabular-nums text-muted-foreground">
        {data.map((w, i) => (
          <span key={w.weekStart.toISOString()} className="flex-1 text-center">
            {i % 2 === last % 2 ? formatWeek(w.weekStart) : ""}
          </span>
        ))}
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
          Prikaži kao tabelu
        </summary>
        <table className="mt-2 w-full max-w-xs text-left tabular-nums">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 font-normal">Nedelja od</th>
              <th className="py-1 text-right font-normal">Registracija</th>
            </tr>
          </thead>
          <tbody>
            {data.map((w) => (
              <tr key={w.weekStart.toISOString()} className="border-t border-border">
                <td className="py-1">{formatWeek(w.weekStart)}</td>
                <td className="py-1 text-right">{w.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
