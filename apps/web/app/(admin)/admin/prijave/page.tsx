import { QueueFilters } from "@/components/admin/queue-filters";
import { ReportRow } from "@/components/admin/report-row";
import { getReportsQueue } from "@/lib/admin-reports";
import type { ReportReason, ReportStatus, ReportTargetType } from "@prisma/client";

interface PageProps {
  searchParams: Promise<{
    status?: string;
    targetType?: string;
    reason?: string;
    q?: string;
  }>;
}

export default async function PrijavePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const reports = await getReportsQueue({
    status: (sp.status as ReportStatus) ?? "PENDING",
    targetType: sp.targetType as ReportTargetType | undefined,
    reason: sp.reason as ReportReason | undefined,
    search: sp.q,
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Prijave</h1>
      <QueueFilters />
      <div className="border rounded-lg bg-card">
        {reports.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">Nema prijava za prikaz.</p>
        ) : (
          reports.map((r) => <ReportRow key={r.id} {...r} />)
        )}
      </div>
    </div>
  );
}
