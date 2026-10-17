import Link from "next/link";
import type { Report } from "@prisma/client";
import { ChevronRight } from "lucide-react";
import { plural } from "@/lib/utils/serbian";

type ReportRowProps = Report & {
  reporter: { id: string; name: string; image: string | null };
  reported: { id: string; name: string; image: string | null };
};

function formatTimeDistance(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "upravo sada";
  if (diffMins < 60) return `pre ${diffMins} min`;
  if (diffHours < 24) return `pre ${diffHours} h`;
  if (diffDays < 30) return `pre ${diffDays} ${plural(diffDays, ["dan", "dana", "dana"])}`;
  return date.toLocaleDateString("sr-Latn");
}

export function ReportRow(report: ReportRowProps) {
  return (
    <Link
      href={`/admin/prijave/${report.id}`}
      className="flex items-center justify-between gap-4 p-4 border-b hover:bg-secondary/50"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 text-sm">
          <span
            className={`w-2 h-2 rounded-full ${
              report.status === "PENDING" ? "bg-red-500" : "bg-muted-foreground/40"
            }`}
          />
          <span className="font-medium uppercase text-xs">{report.reason}</span>
          <span className="text-muted-foreground text-xs">{report.targetType}</span>
        </div>
        <p className="text-sm mt-1">
          <span className="text-muted-foreground">{report.reporter.name}</span>
          {" → "}
          <span>{report.reported.name}</span>
        </p>
        {report.details ? (
          <p className="text-xs text-muted-foreground mt-1 truncate">{report.details}</p>
        ) : null}
      </div>
      <div className="text-right shrink-0">
        <p className="text-xs text-muted-foreground">{formatTimeDistance(report.createdAt)}</p>
        <ChevronRight className="w-4 h-4 ml-auto mt-1 text-muted-foreground" />
      </div>
    </Link>
  );
}
