"use client";
import { useRouter, useSearchParams } from "next/navigation";

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Na čekanju" },
  { value: "REVIEWED", label: "Pregledane" },
  { value: "RESOLVED", label: "Rešene" },
  { value: "DISMISSED", label: "Odbijene" },
];

export function QueueFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const current = params.get("status") ?? "PENDING";

  function setStatus(v: string) {
    const sp = new URLSearchParams(params);
    sp.set("status", v);
    router.push(`/admin/prijave?${sp.toString()}`);
  }

  return (
    <div className="flex gap-2 mb-4 flex-wrap">
      {STATUS_OPTIONS.map((o) => (
        <button
          key={o.value}
          onClick={() => setStatus(o.value)}
          className={`px-3 py-1 rounded-full text-sm border cursor-pointer ${
            current === o.value ? "bg-foreground text-background" : "bg-card hover:bg-secondary"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
