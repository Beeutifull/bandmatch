import Link from "next/link";

/**
 * Server-rendered pagination for admin list pages. Builds prev/next links that
 * preserve all existing query params (filters/search) and only change `page`.
 */
export function AdminPager({
  basePath,
  page,
  totalPages,
  total,
  params,
}: {
  basePath: string;
  page: number;
  totalPages: number;
  total: number;
  params: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;

  const buildHref = (targetPage: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v && k !== "page") sp.set(k, v);
    }
    sp.set("page", String(targetPage));
    return `${basePath}?${sp.toString()}`;
  };

  const linkClass =
    "px-3 py-1.5 rounded-md text-sm border bg-card hover:bg-secondary transition-colors";
  const disabledClass =
    "px-3 py-1.5 rounded-md text-sm border bg-card text-muted-foreground/40 pointer-events-none";

  return (
    <div className="flex items-center justify-between gap-3 mt-4">
      <span className="text-xs text-muted-foreground">
        Strana {page} / {totalPages} · ukupno {total}
      </span>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={buildHref(page - 1)} className={linkClass}>
            ← Prethodna
          </Link>
        ) : (
          <span className={disabledClass}>← Prethodna</span>
        )}
        {page < totalPages ? (
          <Link href={buildHref(page + 1)} className={linkClass}>
            Sledeća →
          </Link>
        ) : (
          <span className={disabledClass}>Sledeća →</span>
        )}
      </div>
    </div>
  );
}
