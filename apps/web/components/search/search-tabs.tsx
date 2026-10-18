"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { BandSearchResult, MusicianSearchResult } from "@/actions/search";
import { ResultsGrid } from "@/components/search/results-grid";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface SearchTabsProps {
  tab: string;
  musicianResults: MusicianSearchResult | null;
  bandResults: BandSearchResult | null;
  matchScores?: Record<string, number>;
  savedIds?: string[];
}

export function SearchTabs({
  tab,
  musicianResults,
  bandResults,
  matchScores,
  savedIds,
}: SearchTabsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onTabChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <Tabs value={tab} onValueChange={onTabChange} className="space-y-6">
      <TabsList className="rounded-xl bg-secondary/80 p-1">
        <TabsTrigger
          value="musicians"
          className="rounded-lg px-5 py-2 text-sm font-medium data-[state=active]:bg-card data-[state=active]:text-card-foreground data-[state=active]:shadow-sm"
        >
          Muzičari
        </TabsTrigger>
        <TabsTrigger
          value="bands"
          className="rounded-lg px-5 py-2 text-sm font-medium data-[state=active]:bg-card data-[state=active]:text-card-foreground data-[state=active]:shadow-sm"
        >
          Bendovi
        </TabsTrigger>
      </TabsList>
      <TabsContent value="musicians">
        {musicianResults && (
          <ResultsGrid
            type="musician"
            data={musicianResults}
            matchScores={matchScores}
            savedIds={savedIds}
          />
        )}
      </TabsContent>
      <TabsContent value="bands">
        {bandResults ? (
          <ResultsGrid type="band" data={bandResults} />
        ) : (
          <div className="py-16 text-center text-muted-foreground">
            <p className="text-lg font-medium">Učitavanje...</p>
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
