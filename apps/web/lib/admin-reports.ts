import { db } from "@/lib/db";
import type { ReportReason, ReportStatus, ReportTargetType } from "@prisma/client";

export interface QueueFilters {
  status?: ReportStatus;
  targetType?: ReportTargetType;
  reason?: ReportReason;
  search?: string;
}

export async function getReportsQueue(filters: QueueFilters) {
  return db.report.findMany({
    where: {
      status: filters.status,
      targetType: filters.targetType,
      reason: filters.reason,
      ...(filters.search
        ? {
            OR: [
              { reporter: { name: { contains: filters.search, mode: "insensitive" } } },
              { reported: { name: { contains: filters.search, mode: "insensitive" } } },
              { reporter: { email: { contains: filters.search, mode: "insensitive" } } },
              { reported: { email: { contains: filters.search, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      reporter: { select: { id: true, name: true, image: true } },
      reported: { select: { id: true, name: true, image: true } },
    },
    take: 100,
  });
}
