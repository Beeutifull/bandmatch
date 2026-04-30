import { db } from "@/lib/db";

export async function getAdminDashboardStats() {
  const [pendingReports, bannedUsers, last24hActions, totalActiveUsers] = await Promise.all([
    db.report.count({ where: { status: "PENDING" } }),
    db.user.count({ where: { bannedAt: { not: null } } }),
    db.adminAction.count({
      where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    }),
    db.user.count({ where: { bannedAt: null } }),
  ]);
  return { pendingReports, bannedUsers, last24hActions, totalActiveUsers };
}
