import type { ReportReason, ReportStatus, ReportTargetType } from "@prisma/client";
import { AdminPager } from "@/components/admin/admin-pager";
import { QueueFilters } from "@/components/admin/queue-filters";
import { ReportRow } from "@/components/admin/report-row";
import { requireSuperAdmin } from "@/lib/admin";
import { getReportsQueue } from "@/lib/admin-reports";

interface PageProps {
  searchParams: Promise<{
    status?: string;
    targetType?: string;
    reason?: string;
    q?: string;
    page?: string;
  }>;
}

export default async function PrijavePage({ searchParams }: PageProps) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const status = (sp.status as ReportStatus) ?? "PENDING";
  const {
    items: reports,
    total,
    page,
    totalPages,
  } = await getReportsQueue({
    status,
    targetType: sp.targetType as ReportTargetType | undefined,
    reason: sp.reason as ReportReason | undefined,
    search: sp.q,
    page: sp.page ? parseInt(sp.page, 10) : 1,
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
      <AdminPager
        basePath="/admin/prijave"
        page={page}
        totalPages={totalPages}
        total={total}
        params={{ status, targetType: sp.targetType, reason: sp.reason, q: sp.q }}
      />
    </div>
  );
}
