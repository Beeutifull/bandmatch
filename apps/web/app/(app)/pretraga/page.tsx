import { Suspense } from "react";
import { getGenres, getInstruments } from "@/actions/profile";
import { searchBands, searchMusicians } from "@/actions/search";
import { FilterBar } from "@/components/search/filter-bar";
import { SearchTabs } from "@/components/search/search-tabs";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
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

  return (
    <div className="space-y-6">
      <Suspense>
        <FilterBar genres={genres} instruments={instruments} />
      </Suspense>
      <Suspense>
        <SearchTabs tab={tab} musicianResults={musicianResults} bandResults={bandResults} savedIds={Array.from(savedIds)} />
      </Suspense>
    </div>
  );
}
