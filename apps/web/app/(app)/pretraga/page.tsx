import { Suspense } from "react";
import { getGenres, getInstruments } from "@/actions/profile";
import { searchBands, searchMusicians } from "@/actions/search";
import { FilterBar } from "@/components/search/filter-bar";
import { SearchTabs } from "@/components/search/search-tabs";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getMusicianMatchesBatch } from "@/lib/matching";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const session = await auth();
  const [genres, instruments] = await Promise.all([getGenres(), getInstruments()]);

  const savedIds = session?.user
    ? await db.savedProfile
        .findMany({
          where: { saverId: session.user.id },
          select: { savedId: true },
        })
        .then((rows) => new Set(rows.map((r) => r.savedId)))
    : new Set<string>();

  const searchInput = {
    query: (params.q as string) || undefined,
    genreIds: params.genres ? (params.genres as string).split(",").filter(Boolean) : undefined,
    instrumentIds: params.instruments ? [params.instruments as string] : undefined,
    city: (params.city as string) || undefined,
    experienceLevel:
      (params.level as "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL") || undefined,
    page: parseInt((params.page as string) || "1", 10),
    perPage: 20,
    sortBy: ((params.sort as string) || "relevance") as "relevance" | "distance" | "newest",
  };

  const tab = (params.tab as string) || "musicians";

  const musicianResults = tab === "musicians" ? await searchMusicians(searchInput) : null;
  const bandResults = tab === "bands" ? await searchBands(searchInput) : null;

  let matchScores: Record<string, number> | undefined;
  if (tab === "musicians" && session?.user && musicianResults?.results?.length) {
    const viewerId = session.user.id;
    const candidateIds = musicianResults.results
      .map((r) => r.user?.id)
      .filter((id): id is string => Boolean(id) && id !== viewerId);
    if (candidateIds.length > 0) {
      const scoreMap = await getMusicianMatchesBatch(viewerId, candidateIds);
      matchScores = Object.fromEntries(
        Array.from(scoreMap.entries()).map(([id, s]) => [id, Math.round(s.score)]),
      );
    }
  }

  return (
    <div className="relative isolate space-y-6">
      <GlassBackdrop />
      <Suspense>
        <FilterBar genres={genres} instruments={instruments} />
      </Suspense>
      <Suspense>
        <SearchTabs
          tab={tab}
          musicianResults={musicianResults}
          bandResults={bandResults}
          matchScores={matchScores}
          savedIds={Array.from(savedIds)}
        />
      </Suspense>
    </div>
  );
}
