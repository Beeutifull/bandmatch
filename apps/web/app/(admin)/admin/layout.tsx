import { ChartBarBig, ChartLine, FileWarning, ScrollText, Shield, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { requireAdmin } from "@/lib/admin";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="min-h-screen flex">
      <aside className="w-60 border-r border-border bg-card p-4 hidden md:block">
        <div className="flex items-center gap-2 mb-6 text-foreground">
          <Shield className="w-5 h-5" />
          <span className="font-semibold">Admin</span>
        </div>
        <nav className="space-y-1 text-sm">
          <AdminNavLink href="/admin" icon={ChartBarBig}>
            Pregled
          </AdminNavLink>
          <AdminNavLink href="/admin/analitika" icon={ChartLine}>
            Analitika
          </AdminNavLink>
          <AdminNavLink href="/admin/prijave" icon={FileWarning}>
            Prijave
          </AdminNavLink>
          <AdminNavLink href="/admin/korisnici" icon={Users}>
            Korisnici
          </AdminNavLink>
          <AdminNavLink href="/admin/audit" icon={ScrollText}>
            Audit log
          </AdminNavLink>
        </nav>
        <div className="mt-6">
          <Link href="/dashboard" className="text-xs text-muted-foreground hover:underline">
            ← Nazad na app
          </Link>
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-6 relative isolate overflow-x-hidden">
        <GlassBackdrop />
        {children}
      </main>
    </div>
  );
}

function AdminNavLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: typeof Shield;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-secondary text-foreground"
    >
      <Icon className="w-4 h-4" />
      {children}
    </Link>
  );
}
