import { Suspense } from "react";
import { searchMusicians, searchBands } from "@/actions/search";
import { getGenres, getInstruments } from "@/actions/profile";
import { FilterBar } from "@/components/search/filter-bar";
import { SearchTabs } from "@/components/search/search-tabs";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [genres, instruments] = await Promise.all([
    getGenres(),
    getInstruments(),
  ]);

  const searchInput = {
    query: (params.q as string) || undefined,
    genreIds: params.genres
      ? (params.genres as string).split(",").filter(Boolean)
      : undefined,
    instrumentIds: params.instruments
      ? [(params.instruments as string)]
      : undefined,
    city: (params.city as string) || undefined,
    experienceLevel: (params.level as "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL") || undefined,
    page: parseInt((params.page as string) || "1"),
    perPage: 20,
    sortBy: ((params.sort as string) || "relevance") as
      | "relevance"
      | "distance"
      | "newest",
  };

  const tab = (params.tab as string) || "musicians";

  const [musicianResults, bandResults] = await Promise.all([
    tab === "musicians" ? searchMusicians(searchInput) : Promise.resolve(null),
    tab === "bands" ? searchBands(searchInput) : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Pretraga</h1>
      <Suspense>
        <FilterBar genres={genres} instruments={instruments} />
      </Suspense>
      <Suspense>
        <SearchTabs
          tab={tab}
          musicianResults={musicianResults}
          bandResults={bandResults}
        />
      </Suspense>
    </div>
  );
}
