"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import type { CityOption } from "@/lib/admin-analytics";

/** Filter po gradu za ponudu i potražnju. Stanje živi u URL-u (?grad=...). */
export function CityFilter({ cities, current }: { cities: CityOption[]; current: string | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function onChange(value: string) {
    const sp = new URLSearchParams(params);
    if (value) sp.set("grad", value);
    else sp.delete("grad");
    const qs = sp.toString();
    startTransition(() => {
      router.replace(qs ? `/admin/analitika?${qs}` : "/admin/analitika", { scroll: false });
    });
  }

  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Grad
      <select
        value={current ?? ""}
        onChange={(e) => onChange(e.target.value)}
        disabled={pending}
        className="rounded-md border border-border bg-card px-2 py-1.5 text-sm text-foreground disabled:opacity-60"
      >
        <option value="">Cela Srbija</option>
        {cities.map((c) => (
          <option key={c.name} value={c.name}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}
