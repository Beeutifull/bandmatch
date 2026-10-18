import { GlassBackdrop } from "@/components/shared/glass-backdrop";

/**
 * Prikazuje se odmah po kliku dok server sprema stranicu. Bez ovoga navigacija
 * nema nikakvu povratnu informaciju dok ne stigne cela stranica, pa aplikacija
 * deluje sporije nego što jeste. Usput, prefetch linkova sada povlači samo ovaj
 * kostur umesto cele dinamičke stranice.
 */
export default function AppLoading() {
  return (
    <div className="relative isolate space-y-6" aria-busy="true" aria-live="polite">
      <GlassBackdrop />
      <span className="sr-only">Učitavanje…</span>
      <div className="h-8 w-48 rounded-lg bg-foreground/[0.08] motion-safe:animate-pulse" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-border bg-gradient-to-br from-foreground/[0.06] to-foreground/[0.02] p-4"
          >
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-foreground/[0.08] motion-safe:animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded bg-foreground/[0.08] motion-safe:animate-pulse" />
                <div className="h-3 w-1/3 rounded bg-foreground/[0.06] motion-safe:animate-pulse" />
              </div>
            </div>
            <div className="mt-4 h-3 w-full rounded bg-foreground/[0.06] motion-safe:animate-pulse" />
            <div className="mt-2 h-3 w-4/5 rounded bg-foreground/[0.06] motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
