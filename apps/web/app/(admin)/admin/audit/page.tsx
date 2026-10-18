import type { AdminActionType } from "@prisma/client";
import Link from "next/link";
import { AdminPager } from "@/components/admin/admin-pager";
import { requireSuperAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

interface PageProps {
  searchParams: Promise<{ action?: string; targetType?: string; page?: string }>;
}

const AUDIT_PAGE_SIZE = 50;

export default async function AuditPage({ searchParams }: PageProps) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const page = Math.max(1, sp.page ? parseInt(sp.page, 10) : 1);
  const where = {
    action: sp.action as AdminActionType | undefined,
    targetType: sp.targetType,
  };
  const [entries, total] = await Promise.all([
    db.adminAction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * AUDIT_PAGE_SIZE,
      take: AUDIT_PAGE_SIZE,
      include: { actor: { select: { name: true } } },
    }),
    db.adminAction.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE));

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Dnevnik akcija</h1>
      <div className="border rounded-lg bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b text-xs text-muted-foreground">
            <tr>
              <th className="p-3 text-left hidden md:table-cell">Vreme</th>
              <th className="p-3 text-left">Admin</th>
              <th className="p-3 text-left">Akcija</th>
              <th className="p-3 text-left">Meta</th>
              <th className="p-3 text-left hidden md:table-cell">Razlog</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-muted-foreground">
                  Nema zapisa u dnevniku.
                </td>
              </tr>
            ) : (
              entries.map((e) => (
                <tr key={e.id} className="border-b last:border-0">
                  <td className="p-3 text-xs whitespace-nowrap hidden md:table-cell">
                    {e.createdAt.toLocaleString("sr-Latn")}
                  </td>
                  <td className="p-3">{e.actor.name}</td>
                  <td className="p-3 font-mono text-xs">{e.action}</td>
                  <td className="p-3 text-xs">
                    {e.targetType === "user" ? (
                      <Link href={`/admin/korisnici/${e.targetId}`} className="underline">
                        korisnik#{e.targetId.slice(0, 8)}
                      </Link>
                    ) : e.targetType === "report" ? (
                      <Link href={`/admin/prijave/${e.targetId}`} className="underline">
                        prijava#{e.targetId.slice(0, 8)}
                      </Link>
                    ) : e.targetType === "school" ? (
                      <Link href={`/admin/skole/${e.targetId}`} className="underline">
                        škola#{e.targetId.slice(0, 8)}
                      </Link>
                    ) : (
                      `${e.targetType}#${e.targetId.slice(0, 8)}`
                    )}
                  </td>
                  <td className="p-3 text-xs hidden md:table-cell">{e.reason ?? ""}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <AdminPager
        basePath="/admin/audit"
        page={page}
        totalPages={totalPages}
        total={total}
        params={{ action: sp.action, targetType: sp.targetType }}
      />
    </div>
  );
}
