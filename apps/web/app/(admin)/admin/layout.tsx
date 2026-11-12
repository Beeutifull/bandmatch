import {
  ChartBarBig,
  ChartLine,
  FileWarning,
  GraduationCap,
  ScrollText,
  Shield,
  Users,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdminSignOut } from "@/components/admin/admin-sign-out";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { requireAdminPanelAccess } from "@/lib/admin";
import { db } from "@/lib/db";

type NavItem = { href: string; label: string; icon: typeof Shield };

const SUPER_ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Pregled", icon: ChartBarBig },
  { href: "/admin/analitika", label: "Analitika", icon: ChartLine },
  { href: "/admin/skole", label: "Škole", icon: GraduationCap },
  { href: "/admin/prijave", label: "Prijave", icon: FileWarning },
  { href: "/admin/korisnici", label: "Korisnici", icon: Users },
  { href: "/admin/audit", label: "Dnevnik akcija", icon: ScrollText },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Layout pušta super admina i osoblje škole. Svaka stranica ima i svoju
  // proveru (requireSuperAdmin / requireSchoolManager), jer layout nije
  // pouzdana granica za autorizaciju u App Router-u.
  const user = await requireAdminPanelAccess();
  const nav: NavItem[] = user.isAdmin
    ? SUPER_ADMIN_NAV
    : [{ href: `/admin/skole/${user.staffSchoolId}`, label: "Moja škola", icon: GraduationCap }];
  const roleLabel = user.isAdmin ? "Super admin" : "Osoblje škole";
  // „Nazad u aplikaciju" ima smisla samo za nalog sa muzičarskim profilom;
  // ostale middleware odmah vraća u panel. Osoblje škole umesto toga dobija
  // link ka javnoj stranici svoje škole.
  const staffSchool =
    !user.onboarded && user.staffSchoolId
      ? await db.schoolPartner.findUnique({
          where: { id: user.staffSchoolId },
          select: { slug: true },
        })
      : null;
  const exitLink = user.onboarded
    ? { href: "/dashboard", label: "← Nazad u aplikaciju" }
    : staffSchool
      ? { href: `/skola/${staffSchool.slug}`, label: "Javna stranica škole →" }
      : null;

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card p-4 md:block">
        <div className="mb-6 text-foreground">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            <span className="font-semibold">Admin</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{roleLabel}</p>
        </div>
        <nav className="space-y-1 text-sm">
          {nav.map((item) => (
            <AdminNavLink key={item.href} item={item} />
          ))}
        </nav>
        {exitLink && (
          <div className="mt-6">
            <Link href={exitLink.href} className="text-xs text-muted-foreground hover:underline">
              {exitLink.label}
            </Link>
          </div>
        )}
        <div className="mt-4 border-t border-border pt-4">
          <AdminSignOut />
        </div>
      </aside>

      {/* Mobilna navigacija: horizontalni red linkova iznad sadržaja */}
      <nav
        aria-label="Admin navigacija"
        className="flex gap-1 overflow-x-auto border-b border-border bg-card px-3 py-2 text-sm md:hidden"
      >
        {nav.map((item) => (
          <AdminNavLink key={item.href} item={item} compact />
        ))}
        <AdminSignOut compact />
      </nav>

      <main className="relative isolate min-w-0 flex-1 overflow-x-hidden p-4 md:p-6">
        <GlassBackdrop />
        {children}
      </main>
    </div>
  );
}

function AdminNavLink({ item, compact }: { item: NavItem; compact?: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={
        compact
          ? "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-foreground hover:bg-secondary"
          : "flex items-center gap-2 rounded-md px-3 py-2 text-foreground hover:bg-secondary"
      }
    >
      <Icon className="h-4 w-4" />
      {item.label}
    </Link>
  );
}
