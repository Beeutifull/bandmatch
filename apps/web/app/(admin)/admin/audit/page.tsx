import Link from "next/link";
import { db } from "@/lib/db";
import type { AdminActionType } from "@prisma/client";

interface PageProps {
  searchParams: Promise<{ action?: string; targetType?: string }>;
}

export default async function AuditPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const entries = await db.adminAction.findMany({
    where: {
      action: sp.action as AdminActionType | undefined,
      targetType: sp.targetType,
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { actor: { select: { name: true } } },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Audit log</h1>
      <div className="border rounded-lg bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b text-xs text-muted-foreground">
            <tr>
              <th className="p-3 text-left">Vreme</th>
              <th className="p-3 text-left">Admin</th>
              <th className="p-3 text-left">Akcija</th>
              <th className="p-3 text-left">Target</th>
              <th className="p-3 text-left">Razlog</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-muted-foreground">
                  Nema audit zapisa.
                </td>
              </tr>
            ) : (
              entries.map((e) => (
                <tr key={e.id} className="border-b last:border-0">
                  <td className="p-3 text-xs whitespace-nowrap">
                    {e.createdAt.toLocaleString("sr-Latn")}
                  </td>
                  <td className="p-3">{e.actor.name}</td>
                  <td className="p-3 font-mono text-xs">{e.action}</td>
                  <td className="p-3 text-xs">
                    {e.targetType === "user" ? (
                      <Link href={`/admin/korisnici/${e.targetId}`} className="underline">
                        user#{e.targetId.slice(0, 8)}
                      </Link>
                    ) : e.targetType === "report" ? (
                      <Link href={`/admin/prijave/${e.targetId}`} className="underline">
                        report#{e.targetId.slice(0, 8)}
                      </Link>
                    ) : (
                      `${e.targetType}#${e.targetId.slice(0, 8)}`
                    )}
                  </td>
                  <td className="p-3 text-xs">{e.reason ?? ""}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
