import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdminPanelAccess, requireSuperAdmin } from "@/lib/admin";
import { getAdminDashboardStats } from "@/lib/admin-stats";

export default async function AdminDashboardPage() {
  // Osoblje škole nema pregled moderacije: šalji ga na stranicu njegove škole.
  const user = await requireAdminPanelAccess();
  if (!user.isAdmin && user.staffSchoolId) redirect(`/admin/skole/${user.staffSchoolId}`);
  await requireSuperAdmin();
  const stats = await getAdminDashboardStats();
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Pregled</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Prijave na čekanju" value={stats.pendingReports} />
        <StatCard label="Banovani korisnici" value={stats.bannedUsers} />
        <StatCard label="Akcije (24h)" value={stats.last24hActions} />
        <StatCard label="Korisnici bez bana" value={stats.totalActiveUsers} />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground font-normal">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}
