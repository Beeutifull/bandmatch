import { notFound } from "next/navigation";
import { cancelEvent, hideMedia, hideReview } from "@/actions/admin/content";
import { dismissReport, markReportReviewed, resolveReport } from "@/actions/admin/reports";
import { banUser, warnUser } from "@/actions/admin/users";
import { AdminActionButton } from "@/components/admin/admin-action-button";
import { TargetPreview } from "@/components/admin/target-preview";
import { requireSuperAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ReportDetailPage({ params }: PageProps) {
  await requireSuperAdmin();
  const { id } = await params;
  const report = await db.report.findUnique({
    where: { id },
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      reported: { select: { id: true, name: true, email: true, bannedAt: true } },
    },
  });
  if (!report) notFound();

  const otherCount = await db.report.count({
    where: { reportedId: report.reportedId, id: { not: report.id } },
  });

  // Extract variables so inline "use server" closures can capture them
  const reportedId = report.reportedId;
  const reportTargetId = report.targetId;
  const rid = report.id;

  async function handleWarn(reason: string) {
    "use server";
    await warnUser({ userId: reportedId, reason, reportId: rid });
  }
  async function handleBan(reason: string) {
    "use server";
    await banUser({ userId: reportedId, reason, reportId: rid });
  }
  async function handleHideMedia(reason: string) {
    "use server";
    await hideMedia({ mediaId: reportTargetId, reason, reportId: rid });
  }
  async function handleHideReview(reason: string) {
    "use server";
    await hideReview({ reviewId: reportTargetId, reason, reportId: rid });
  }
  async function handleCancelEvent(reason: string) {
    "use server";
    await cancelEvent({ eventId: reportTargetId, reason, reportId: rid });
  }
  async function handleResolve(_reason: string) {
    "use server";
    await resolveReport({ reportId: rid });
  }
  async function handleDismiss(_reason: string) {
    "use server";
    await dismissReport({ reportId: rid });
  }
  async function handleMarkReviewed(_reason: string) {
    "use server";
    await markReportReviewed({ reportId: rid });
  }

  const isUserAlreadyBanned = !!report.reported.bannedAt;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Prijava — {report.reason}</h1>
        <p className="text-sm text-muted-foreground">
          {report.reporter.name} → {report.reported.name}
        </p>
        {report.details ? <p className="mt-2 text-sm">{report.details}</p> : null}
      </div>

      <section>
        <h2 className="text-sm font-semibold mb-2">Prijavljeni sadržaj</h2>
        <TargetPreview targetType={report.targetType} targetId={report.targetId} />
      </section>

      {otherCount > 0 ? (
        <p className="text-sm">
          Ostale prijave protiv ovog korisnika: <strong>{otherCount}</strong>
        </p>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Akcije</h2>
        <div className="flex flex-wrap gap-2">
          {report.targetType === "MEDIA" && (
            <AdminActionButton
              label="Sakrij medij"
              variant="destructive"
              confirmTitle="Sakrij medij"
              confirmDescription="Medij više neće biti javno vidljiv. Vlasnik dobija obaveštenje."
              onConfirm={handleHideMedia}
            />
          )}
          {report.targetType === "REVIEW" && (
            <AdminActionButton
              label="Sakrij recenziju"
              variant="destructive"
              confirmTitle="Sakrij recenziju"
              confirmDescription="Recenzija neće biti vidljiva javno."
              onConfirm={handleHideReview}
            />
          )}
          {report.targetType === "EVENT" && (
            <AdminActionButton
              label="Otkaži događaj"
              variant="destructive"
              confirmTitle="Otkaži događaj"
              confirmDescription="Događaj se označava kao otkazan."
              onConfirm={handleCancelEvent}
            />
          )}

          <AdminActionButton
            label={report.targetType === "USER" ? "Upozori" : "Upozori autora"}
            variant="outline"
            confirmTitle="Upozori korisnika"
            confirmDescription="Korisnik dobija upozorenje u aplikaciji. Nalog ostaje aktivan."
            onConfirm={handleWarn}
          />

          {isUserAlreadyBanned ? (
            <span className="text-xs text-muted-foreground self-center">
              Korisnik je već banovan.
            </span>
          ) : (
            <AdminActionButton
              label={report.targetType === "USER" ? "Banuj" : "Banuj autora"}
              variant="destructive"
              confirmTitle="Banuj korisnika"
              confirmDescription="Korisnik gubi pristup i uklanja se iz svih bendova (gde je jedini admin, admin postaje drugi član, a bend bez drugih članova se briše). Njegovi događaji se otkazuju. Ban se kasnije može skinuti."
              onConfirm={handleBan}
            />
          )}

          <AdminActionButton
            label="Reši (bez akcije)"
            variant="outline"
            requireReason={false}
            confirmTitle="Označi prijavu rešenom"
            confirmDescription="Podnosilac prijave dobija obaveštenje da je prijava razmotrena."
            onConfirm={handleResolve}
          />
          <AdminActionButton
            label="Odbij"
            variant="outline"
            requireReason={false}
            confirmTitle="Odbij prijavu"
            confirmDescription="Prijava se označava kao neosnovana i odbija se."
            onConfirm={handleDismiss}
          />
          <AdminActionButton
            label="Pregledano"
            variant="outline"
            requireReason={false}
            confirmTitle="Označi pregledanim"
            confirmDescription="Vraćaš se kasnije; podnosilac prijave ne dobija obaveštenje."
            onConfirm={handleMarkReviewed}
          />
        </div>
      </section>
    </div>
  );
}
