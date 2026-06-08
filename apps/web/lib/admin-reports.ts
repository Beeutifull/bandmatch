import { db } from "@/lib/db";
import type { ReportReason, ReportStatus, ReportTargetType } from "@prisma/client";

export interface QueueFilters {
  status?: ReportStatus;
  targetType?: ReportTargetType;
  reason?: ReportReason;
  search?: string;
  page?: number;
}

const REPORTS_PAGE_SIZE = 25;

export async function getReportsQueue(filters: QueueFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const where = {
    status: filters.status,
    targetType: filters.targetType,
    reason: filters.reason,
    ...(filters.search
      ? {
          OR: [
            { reporter: { name: { contains: filters.search, mode: "insensitive" as const } } },
            { reported: { name: { contains: filters.search, mode: "insensitive" as const } } },
            { reporter: { email: { contains: filters.search, mode: "insensitive" as const } } },
            { reported: { email: { contains: filters.search, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    db.report.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        reporter: { select: { id: true, name: true, image: true } },
        reported: { select: { id: true, name: true, image: true } },
      },
      skip: (page - 1) * REPORTS_PAGE_SIZE,
      take: REPORTS_PAGE_SIZE,
    }),
    db.report.count({ where }),
  ]);

  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / REPORTS_PAGE_SIZE)) };
}
