import Link from "next/link";
import { AdminPager } from "@/components/admin/admin-pager";
import { requireSuperAdmin } from "@/lib/admin";
import { listAdminUsers, type UserListFilter } from "@/lib/admin-users";

interface PageProps {
  searchParams: Promise<{ filter?: string; q?: string; page?: string }>;
}

const FILTERS = [
  { value: "all", label: "Svi" },
  { value: "active", label: "Aktivni" },
  { value: "warned", label: "Sa upozorenjem" },
  { value: "banned", label: "Banovani" },
];

export default async function KorisniciPage({ searchParams }: PageProps) {
  await requireSuperAdmin();
  const sp = await searchParams;
  const filter = (sp.filter ?? "all") as UserListFilter;
  const {
    items: users,
    total,
    page,
    totalPages,
  } = await listAdminUsers({ filter, search: sp.q, page: sp.page ? parseInt(sp.page, 10) : 1 });

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-4">Korisnici</h1>
      <div className="flex gap-2 mb-4 flex-wrap">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/admin/korisnici?filter=${f.value}`}
            className={`px-3 py-1 rounded-full text-sm border ${
              filter === f.value ? "bg-foreground text-background" : "bg-card hover:bg-secondary"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      <form action="/admin/korisnici" className="mb-4 flex max-w-md gap-2">
        {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
        <input
          type="search"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Ime ili email"
          aria-label="Pretraga korisnika"
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-1.5 text-sm"
        />
        <button type="submit" className="rounded-md border border-border bg-card px-3 py-1.5 text-sm hover:bg-secondary">
          Traži
        </button>
      </form>
      <div className="border rounded-lg bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="p-3">Ime</th>
              <th className="p-3 hidden md:table-cell">Email</th>
              <th className="p-3 hidden md:table-cell">Grad</th>
              <th className="p-3">Status</th>
              <th className="p-3 hidden md:table-cell">Registrovan</th>
              <th className="p-3 hidden md:table-cell">Poslednja aktivnost</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="p-3">
                  {u.name}{" "}
                  {u.isAdmin && <span className="text-xs text-blue-500 ml-1">(super admin)</span>}
                  {u.staffSchool && (
                    <span className="text-xs text-muted-foreground ml-1">
                      (osoblje: {u.staffSchool.name})
                    </span>
                  )}
                </td>
                <td className="p-3 text-muted-foreground hidden md:table-cell">{u.email}</td>
                <td className="p-3 hidden md:table-cell">{u.musicianProfile?.city ?? "—"}</td>
                <td className="p-3">
                  {u.bannedAt ? (
                    <span className="text-red-500">Banovan</span>
                  ) : u.warningCount > 0 ? (
                    <span className="text-yellow-500">⚠ {u.warningCount}</span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="p-3 text-xs hidden md:table-cell">
                  {u.createdAt.toLocaleDateString("sr-Latn")}
                </td>
                <td className="p-3 text-xs hidden md:table-cell">
                  {u.lastActiveAt.toLocaleDateString("sr-Latn")}
                </td>
                <td className="p-3">
                  <Link href={`/admin/korisnici/${u.id}`} className="text-xs underline">
                    Detalji
                  </Link>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  Nema korisnika.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <AdminPager
        basePath="/admin/korisnici"
        page={page}
        totalPages={totalPages}
        total={total}
        params={{ filter, q: sp.q }}
      />
    </div>
  );
}
