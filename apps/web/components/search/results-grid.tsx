"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MusicianCard } from "@/components/profile/musician-card";
import { BandCard } from "@/components/band/band-card";
import type { MusicianSearchResult, BandSearchResult } from "@/actions/search";

type ResultsGridProps =
  | { type: "musician"; data: MusicianSearchResult; matchScores?: Record<string, number> }
  | { type: "band"; data: BandSearchResult; matchScores?: Record<string, number> };

export function ResultsGrid(props: ResultsGridProps) {
  const { type, data, matchScores } = props;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function goToPage(page: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`${pathname}?${params.toString()}`);
  }

  if (data.results.length === 0) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <p className="text-lg font-medium">Nema rezultata</p>
        <p className="text-sm mt-1.5">Pokusajte sa drugim filterima.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        {data.total} {data.total === 1 ? "rezultat" : data.total < 5 ? "rezultata" : "rezultata"}
      </p>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {type === "band"
          ? (data as BandSearchResult).results.map((item) => (
              <BandCard
                key={item.id}
                id={item.id}
                name={item.name}
                city={item.city}
                memberCount={item._count?.members ?? 0}
                genres={item.genres}
                instrumentNeeds={item.instrumentNeeds}
              />
            ))
          : (data as MusicianSearchResult).results.map((item) => (
              <MusicianCard
                key={item.id}
                user={item.user}
                city={item.city}
                experienceLevel={item.experienceLevel}
                instruments={item.instruments}
                genres={item.genres}
                matchScore={matchScores?.[item.user?.id]}
              />
            ))}
      </div>

      {/* Pagination */}
      {data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-6">
          <Button
            variant="outline"
            size="sm"
            disabled={data.page <= 1}
            onClick={() => goToPage(data.page - 1)}
            className="rounded-xl border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Prethodna
          </Button>
          <span className="text-sm font-medium text-muted-foreground px-3">
            {data.page} / {data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={data.page >= data.totalPages}
            onClick={() => goToPage(data.page + 1)}
            className="rounded-xl border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
          >
            Sledeca
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
