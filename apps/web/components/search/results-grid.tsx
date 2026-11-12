"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { BandSearchResult, MusicianSearchResult } from "@/actions/search";
import { BandCard } from "@/components/band/band-card";
import { MusicianCard } from "@/components/profile/musician-card";
import { Button } from "@/components/ui/button";

type ResultsGridProps =
  | { type: "musician"; data: MusicianSearchResult; matchScores?: Record<string, number>; savedIds?: string[] }
  | { type: "band"; data: BandSearchResult };

export function ResultsGrid(props: ResultsGridProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function goToPage(page: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`${pathname}?${params.toString()}`);
  }

  if (props.data.results.length === 0) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <p className="text-lg font-medium">Nema rezultata</p>
        <p className="text-sm mt-1.5">Pokušaj sa drugim filterima.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        {props.data.total}{" "}
        {props.data.total === 1 ? "rezultat" : props.data.total < 5 ? "rezultata" : "rezultata"}
      </p>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {props.type === "band"
          ? props.data.results.map((item) => (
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
          : props.data.results.map((item) => (
              <MusicianCard
                key={item.id}
                user={item.user}
                city={item.city}
                experienceLevel={item.experienceLevel}
                instruments={item.instruments}
                genres={item.genres}
                matchScore={props.matchScores?.[item.user?.id]}
                initialSaved={props.savedIds?.includes(item.user?.id) ?? false}
                school={item.user?.schoolVerification?.school}
                variant="glass"
              />
            ))}
      </div>

      {/* Pagination */}
      {props.data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-6">
          <Button
            variant="outline"
            size="sm"
            disabled={props.data.page <= 1}
            onClick={() => goToPage(props.data.page - 1)}
            className="rounded-xl border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Prethodna
          </Button>
          <span className="text-sm font-medium text-muted-foreground px-3">
            {props.data.page} / {props.data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={props.data.page >= props.data.totalPages}
            onClick={() => goToPage(props.data.page + 1)}
            className="rounded-xl border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors"
          >
            Sledeća
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
