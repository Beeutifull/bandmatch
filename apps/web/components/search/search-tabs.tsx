"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ResultsGrid } from "@/components/search/results-grid";

interface SearchTabsProps {
  tab: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  musicianResults: any | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  bandResults: any | null;
}

export function SearchTabs({ tab, musicianResults, bandResults }: SearchTabsProps) {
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
    <Tabs value={tab} onValueChange={onTabChange}>
      <TabsList>
        <TabsTrigger value="musicians">Muzičari</TabsTrigger>
        <TabsTrigger value="bands">Bendovi</TabsTrigger>
      </TabsList>
      <TabsContent value="musicians">
        {musicianResults && (
          <ResultsGrid type="musician" data={musicianResults} />
        )}
      </TabsContent>
      <TabsContent value="bands">
        {bandResults && <ResultsGrid type="band" data={bandResults} />}
      </TabsContent>
    </Tabs>
  );
}
