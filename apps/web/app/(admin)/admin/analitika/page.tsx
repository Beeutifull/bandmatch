import { CityFilter } from "@/components/admin/analytics/city-filter";
import { HorizontalBars } from "@/components/admin/analytics/horizontal-bars";
import {
  AnalyticsSection,
  EmptyState,
  formatPercent,
  numberFormat,
  StatTile,
} from "@/components/admin/analytics/primitives";
import { SupplyDemandChart } from "@/components/admin/analytics/supply-demand-chart";
import { WeeklySignupsChart } from "@/components/admin/analytics/weekly-signups-chart";
import { requireSuperAdmin } from "@/lib/admin";
import { cachedAnalytics } from "@/lib/admin-analytics";

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ grad?: string | string[] }>;
}) {
  await requireSuperAdmin();
  const { grad } = await searchParams;
  // ?grad=a&grad=b daje niz; uzimamo samo prost string.
  const city = (typeof grad === "string" ? grad.trim().slice(0, 80) : "") || null;

  const [kpis, weekly, funnel, cities, supplyDemand, lookingFor, schools] = await Promise.all([
    cachedAnalytics.kpis(),
    cachedAnalytics.weeklySignups(12),
    cachedAnalytics.funnel(),
    cachedAnalytics.cities(),
    cachedAnalytics.supplyDemand(city),
    cachedAnalytics.lookingFor(),
    cachedAnalytics.schools(),
  ]);

  const registered = funnel[0]?.count ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Analitika</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Računa se iz baze, bez banovanih i admin naloga. Aktivnost je približna: poslednja
          aktivnost se beleži kad korisnik zatvori aplikaciju.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label="Korisnika"
          value={numberFormat.format(kpis.totalUsers)}
          hint={`+${numberFormat.format(kpis.newUsers7d)} u poslednjih 7 dana`}
        />
        <StatTile
          label="Aktivni u 7 dana"
          value={numberFormat.format(kpis.activeUsers7d)}
          hint={`${numberFormat.format(kpis.activeUsers30d)} u poslednjih 30 dana`}
        />
        <StatTile
          label="Poruka u 7 dana"
          value={numberFormat.format(kpis.messages7d)}
          hint={`${numberFormat.format(kpis.totalBands)} bendova ukupno`}
        />
        <StatTile
          label="Razgovori sa odgovorom"
          value={formatPercent(kpis.conversationsWithReply, kpis.conversationsWithMessages)}
          hint={`${numberFormat.format(kpis.conversationsWithReply)} od ${numberFormat.format(kpis.conversationsWithMessages)} razgovora`}
        />
      </div>

      <AnalyticsSection
        title="Registracije po nedelji"
        description="Poslednjih 12 nedelja, nedelja počinje ponedeljkom."
      >
        <WeeklySignupsChart data={weekly} />
      </AnalyticsSection>

      <div className="grid gap-6 lg:grid-cols-2">
        <AnalyticsSection
          title="Aktivacioni levak"
          description="Koliko registrovanih je stiglo do svakog koraka. Koraci nisu obavezno redom."
        >
          <HorizontalBars
            rows={funnel.map((s) => ({ key: s.key, label: s.label, value: s.count }))}
            base={registered}
            ariaLabel="Aktivacioni levak"
          />
        </AnalyticsSection>

        <AnalyticsSection
          title="Šta muzičari traže"
          description="Jedan muzičar može tražiti više stvari."
        >
          <HorizontalBars
            rows={lookingFor.map((r) => ({ key: r.key, label: r.label, value: r.count }))}
            ariaLabel="Šta muzičari traže"
          />
        </AnalyticsSection>
      </div>

      <AnalyticsSection
        title="Ponuda i potražnja po instrumentu"
        description="Otvorena mesta u bendovima naspram muzičara koji sviraju taj instrument."
        action={<CityFilter cities={cities} current={city} />}
      >
        <SupplyDemandChart rows={supplyDemand} />
      </AnalyticsSection>

      <AnalyticsSection
        title="Škole partneri"
        description="Verifikovani polaznici i njihova aktivnost na platformi."
      >
        {schools.length === 0 ? (
          <EmptyState>Nema aktivnih škola partnera.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm tabular-nums">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-2 font-normal">Škola</th>
                  <th className="py-2 pl-4 text-right font-normal">Verifikovanih</th>
                  <th className="py-2 pl-4 text-right font-normal">Aktivnih u 30 dana</th>
                  <th className="py-2 pl-4 text-right font-normal">U bendu</th>
                </tr>
              </thead>
              <tbody>
                {schools.map((s) => (
                  <tr key={s.name} className="border-t border-border">
                    <td className="py-2 text-foreground">{s.name}</td>
                    <td className="py-2 pl-4 text-right">{s.verified}</td>
                    <td className="py-2 pl-4 text-right">{s.active30d}</td>
                    <td className="py-2 pl-4 text-right">{s.inBand}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Napomena: verifikacija trenutno prihvata bilo koji kod oblika „SV-…“, pa ovaj broj nije
          pouzdan dok se ne uvedu kodovi koje izdaje škola.
        </p>
      </AnalyticsSection>
    </div>
  );
}
