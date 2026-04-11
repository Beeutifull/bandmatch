import { Suspense } from "react";
import { searchMusicians, searchBands } from "@/actions/search";
import { getGenres, getInstruments } from "@/actions/profile";
import { FilterBar } from "@/components/search/filter-bar";
import { SearchTabs } from "@/components/search/search-tabs";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getMatchesForMusician } from "@/lib/matching";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [genres, instruments, session] = await Promise.all([
    getGenres(),
    getInstruments(),
    auth(),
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

  const musicianResults =
    tab === "musicians" ? await searchMusicians(searchInput) : null;
  const bandResults =
    tab === "bands" ? await searchBands(searchInput) : null;

  // Calculate match scores if user has a profile
  let matchScoreMap: Record<string, number> = {};
  if (session?.user && musicianResults) {
    const userProfile = await db.musicianProfile.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });
    if (userProfile) {
      const matches = await getMatchesForMusician(userProfile.id, 100);
      matchScoreMap = Object.fromEntries(
        matches.map((m) => [m.userId, Math.round(m.score)])
      );
    }
  }

  return (
    <div className="space-y-6">
      <Suspense>
        <FilterBar genres={genres} instruments={instruments} />
      </Suspense>
      <Suspense>
        <SearchTabs
          tab={tab}
          musicianResults={musicianResults}
          bandResults={bandResults}
          matchScores={matchScoreMap}
        />
      </Suspense>
    </div>
  );
}
