import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnalyticsSection, EmptyState, StatTile } from "@/components/admin/analytics/primitives";
import {
  AddStaffForm,
  GenerateCodesForm,
  RemoveStaffButton,
  RevokeCodeButton,
  RevokeVerificationButton,
  SchoolActiveToggle,
  SchoolForm,
} from "@/components/admin/schools/school-client";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireSchoolManager } from "@/lib/admin";
import { getSchoolAdminData, type SchoolCodeStatus } from "@/lib/schools";

const STATUS_LABEL: Record<SchoolCodeStatus, string> = {
  unused: "Slobodan",
  used: "Iskorišćen",
  revoked: "Opozvan",
  expired: "Istekao",
};

const dateFormat = new Intl.DateTimeFormat("sr-Latn-RS", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
});

export default async function AdminSchoolPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const user = await requireSchoolManager(id);
  // Samo string vrednost: ?polaznik=a&polaznik=b ne sme da obori stranicu.
  const query = typeof sp.polaznik === "string" ? sp.polaznik : undefined;
  const data = await getSchoolAdminData(id, query);
  if (!data) notFound();
  const {
    school,
    staff,
    codes,
    codeCounts,
    students,
    studentCount,
    studentQuery,
    studentsPageSize,
    codesPageSize,
  } = data;
  const isSuperAdmin = user.isAdmin;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {isSuperAdmin && (
            <Link href="/admin/skole" className="text-xs text-muted-foreground hover:underline">
              ← Sve škole
            </Link>
          )}
          <h1 className="mt-1 text-2xl font-semibold">{school.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {school.city} · {school.isActive ? "aktivna" : "neaktivna"}
            {school.isActive && (
              <>
                {" · "}
                <Link
                  href={`/skola/${school.slug}`}
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  javna stranica <ExternalLink className="h-3 w-3" />
                </Link>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Verifikovanih polaznika" value={String(studentCount)} />
        <StatTile label="Slobodnih kodova" value={String(codeCounts.unused)} />
        <StatTile label="Iskorišćenih kodova" value={String(codeCounts.used)} />
        <StatTile
          label="Opozvanih ili isteklih"
          value={String(codeCounts.revoked + codeCounts.expired)}
        />
      </div>

      <AnalyticsSection
        title="Napravi kodove"
        description="Svaki kod važi jednom. Polaznik ga unosi na javnoj stranici škole i dobija bedž na profilu."
      >
        {school.isActive ? (
          <GenerateCodesForm schoolId={school.id} />
        ) : (
          <EmptyState>Škola nije aktivna, pa se kodovi ne mogu praviti.</EmptyState>
        )}
      </AnalyticsSection>

      <AnalyticsSection title="Kodovi" description={`Poslednjih ${codesPageSize}, najnoviji prvi.`}>
        {codes.length === 0 ? (
          <EmptyState>Još nema kodova.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:min-w-[40rem] sm:text-sm">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-normal">Kod</th>
                  <th className="hidden py-2 pr-3 font-normal sm:table-cell">Program</th>
                  <th className="py-2 pr-3 font-normal">Status</th>
                  <th className="py-2 pr-3 font-normal">Iskoristio</th>
                  <th className="hidden py-2 pr-3 font-normal sm:table-cell">Važi do</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {codes.map((c) => (
                  <tr key={c.id} className="border-t border-border">
                    <td className="whitespace-nowrap py-2 pr-3 font-mono tabular-nums text-foreground">{c.code}</td>
                    <td className="hidden py-2 pr-3 text-muted-foreground sm:table-cell">
                      {c.program ?? "—"}
                    </td>
                    <td className="py-2 pr-3 text-foreground">{STATUS_LABEL[c.status]}</td>
                    <td className="py-2 pr-3">
                      {c.usedBy ? (
                        <Link href={`/profil/${c.usedBy.id}`} className="hover:underline">
                          {c.usedBy.name}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="hidden py-2 pr-3 tabular-nums text-muted-foreground sm:table-cell">
                      {c.expiresAt ? dateFormat.format(c.expiresAt) : "bez roka"}
                    </td>
                    <td className="py-2 text-right">
                      {c.status === "unused" && <RevokeCodeButton codeId={c.id} code={c.code} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AnalyticsSection>

      <AnalyticsSection
        title="Polaznici"
        description={
          studentCount > studentsPageSize
            ? `Muzičari koji su potvrdili da idu u ovu školu. Prikazano poslednjih ${studentsPageSize}, ostale nađi po imenu.`
            : "Muzičari koji su potvrdili da idu u ovu školu."
        }
      >
        {studentCount > studentsPageSize && (
          <form className="mb-3 flex gap-2">
            <Label htmlFor="student-search" className="sr-only">
              Pretraga polaznika po imenu
            </Label>
            <Input
              id="student-search"
              name="polaznik"
              defaultValue={studentQuery}
              placeholder="Ime polaznika"
              maxLength={80}
              className="sm:max-w-xs"
            />
            <Button type="submit" variant="outline">
              Traži
            </Button>
          </form>
        )}
        {students.length === 0 ? (
          <EmptyState>
            {studentQuery ? "Nema polaznika sa tim imenom." : "Još nema verifikovanih polaznika."}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {students.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <Link
                  href={`/profil/${v.user.id}`}
                  className="flex min-w-0 items-center gap-3 hover:underline"
                >
                  <UserAvatar
                    name={v.user.name}
                    image={v.user.image}
                    className="h-8 w-8 rounded-lg"
                  />
                  <span className="truncate text-sm text-foreground">{v.user.name}</span>
                </Link>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{v.program ?? "bez programa"}</span>
                  <span className="tabular-nums">{dateFormat.format(v.verifiedAt)}</span>
                  <RevokeVerificationButton verificationId={v.id} name={v.user.name} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </AnalyticsSection>

      {isSuperAdmin && (
        <>
          <AnalyticsSection
            title="Osoblje škole"
            description="Osoblje pravi kodove i upravlja polaznicima ove škole. Osoba mora prvo da ima nalog."
          >
            {staff.length > 0 && (
              <ul className="mb-4 divide-y divide-border">
                {staff.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar name={s.name} image={s.image} className="h-8 w-8 rounded-lg" />
                      <div className="min-w-0">
                        <p className="truncate text-sm text-foreground">{s.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{s.email}</p>
                      </div>
                    </div>
                    <RemoveStaffButton schoolId={school.id} userId={s.id} name={s.name} />
                  </li>
                ))}
              </ul>
            )}
            <AddStaffForm schoolId={school.id} />
          </AnalyticsSection>

          <AnalyticsSection
            title="Podaci o školi"
            action={<SchoolActiveToggle schoolId={school.id} isActive={school.isActive} />}
          >
            <SchoolForm
              schoolId={school.id}
              initial={{
                name: school.name,
                city: school.city,
                websiteUrl: school.websiteUrl ?? "",
                description: school.description ?? "",
              }}
            />
          </AnalyticsSection>
        </>
      )}
    </div>
  );
}
