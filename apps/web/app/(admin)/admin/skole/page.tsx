import Link from "next/link";
import { AnalyticsSection, EmptyState } from "@/components/admin/analytics/primitives";
import { SchoolForm } from "@/components/admin/schools/school-client";
import { requireSuperAdmin } from "@/lib/admin";
import { listSchoolsForAdmin } from "@/lib/schools";

export default async function AdminSchoolsPage() {
  await requireSuperAdmin();
  const schools = await listSchoolsForAdmin();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Škole</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Škole partneri izdaju kodove svojim polaznicima. Osoblje škole vidi samo svoju školu.
        </p>
      </div>

      <AnalyticsSection title="Sve škole">
        {schools.length === 0 ? (
          <EmptyState>Još nema škola.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm tabular-nums">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-2 font-normal">Škola</th>
                  <th className="py-2 font-normal">Grad</th>
                  <th className="py-2 pl-4 text-right font-normal">Osoblje</th>
                  <th className="py-2 pl-4 text-right font-normal">Polaznika</th>
                  <th className="py-2 pl-4 text-right font-normal">Slobodnih kodova</th>
                  <th className="py-2 pl-4 text-right font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {schools.map((s) => (
                  <tr key={s.id} className="border-t border-border">
                    <td className="py-2">
                      <Link
                        href={`/admin/skole/${s.id}`}
                        className="text-foreground hover:underline"
                      >
                        {s.name}
                      </Link>
                    </td>
                    <td className="py-2 text-muted-foreground">{s.city}</td>
                    <td className="py-2 pl-4 text-right">{s._count.staff}</td>
                    <td className="py-2 pl-4 text-right">{s._count.verifications}</td>
                    <td className="py-2 pl-4 text-right">{s.unusedCodes}</td>
                    <td className="py-2 pl-4 text-right text-muted-foreground">
                      {s.isActive ? "Aktivna" : "Neaktivna"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AnalyticsSection>

      <AnalyticsSection
        title="Nova škola"
        description="Posle pravljenja dodaj osoblje škole, pa oni mogu sami da prave kodove."
      >
        <SchoolForm />
      </AnalyticsSection>
    </div>
  );
}
