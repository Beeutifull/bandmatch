"use client";

import { SlidersHorizontal } from "lucide-react";
import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FilterBarProps {
  genres: { id: string; name: string; slug: string }[];
  instruments: {
    id: string;
    name: string;
    icon: string | null;
    category: string | null;
  }[];
}

const EXP_LEVELS = [
  { value: "BEGINNER", label: "Početnik" },
  { value: "INTERMEDIATE", label: "Srednji nivo" },
  { value: "ADVANCED", label: "Napredni" },
  { value: "PROFESSIONAL", label: "Profesionalac" },
] as const;

export function FilterBar({ genres, instruments }: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedGenres = searchParams.get("genres")?.split(",").filter(Boolean) ?? [];
  const selectedInstrument = searchParams.get("instruments") ?? "";
  const query = searchParams.get("q") ?? "";
  const city = searchParams.get("city") ?? "";
  const level = searchParams.get("level") ?? "";
  const sort = searchParams.get("sort") ?? "relevance";
  // Nivo i sortiranje važe samo za muzičare; na tabu Bendovi ne rade ništa.
  const isBands = searchParams.get("tab") === "bands";

  const [showFilters, setShowFilters] = useState(false);
  const activeCount =
    selectedGenres.length +
    [city, level, selectedInstrument].filter(Boolean).length +
    (sort !== "relevance" ? 1 : 0);

  const debounceRef = useRef<NodeJS.Timeout>(null);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      // Reset to page 1 when filters change
      params.delete("page");
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams],
  );

  const debouncedUpdate = useCallback(
    (updates: Record<string, string | null>) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        updateParams(updates);
      }, 300);
    },
    [updateParams],
  );

  function toggleGenre(genreId: string) {
    const next = selectedGenres.includes(genreId)
      ? selectedGenres.filter((id) => id !== genreId)
      : [...selectedGenres, genreId];
    updateParams({ genres: next.length > 0 ? next.join(",") : null });
  }

  return (
    <div className="rounded-2xl border border-border bg-card/80 backdrop-blur-xl p-5 space-y-5">
      {/* Search input - larger with icon */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          id="search-q"
          placeholder="Ime, instrument, bio..."
          defaultValue={query}
          className="h-10 pl-11 rounded-md border-border bg-secondary/50 focus-visible:ring-primary/30 focus-visible:ring-2"
          onChange={(e) => {
            debouncedUpdate({ q: e.target.value || null });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (debounceRef.current) clearTimeout(debounceRef.current);
              updateParams({ q: e.currentTarget.value || null });
            }
          }}
        />
      </div>

      {/* Mobile-only: toggle to reveal filters (results stay near the top) */}
      <button
        type="button"
        onClick={() => setShowFilters((v) => !v)}
        className="sm:hidden flex w-full items-center justify-between rounded-md border border-border bg-secondary/50 px-4 py-2.5 text-sm font-medium"
        aria-expanded={showFilters}
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" />
          Filteri
          {activeCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
              {activeCount}
            </span>
          )}
        </span>
        <span className="text-muted-foreground">{showFilters ? "Sakrij" : "Prikaži"}</span>
      </button>

      {/* Filters — collapsed on mobile (toggle above), always shown on sm+ */}
      <div className={`${showFilters ? "block" : "hidden"} sm:block space-y-5`}>
      {/* Filter dropdowns row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label
            htmlFor="search-city"
            className="text-xs font-medium text-muted-foreground uppercase tracking-wide"
          >
            Grad
          </Label>
          <Input
            id="search-city"
            placeholder="npr. Beograd"
            defaultValue={city}
            className="rounded-md border-border bg-secondary/50 focus-visible:ring-primary/30 focus-visible:ring-2"
            onChange={(e) => {
              debouncedUpdate({ city: e.target.value || null });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                if (debounceRef.current) clearTimeout(debounceRef.current);
                updateParams({ city: e.currentTarget.value || null });
              }
            }}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Instrument
          </Label>
          <Select
            value={selectedInstrument}
            onValueChange={(val) => updateParams({ instruments: val === "all" ? null : val })}
          >
            <SelectTrigger className="rounded-md border-border bg-secondary/50 focus:ring-primary/30 focus:ring-2">
              <SelectValue placeholder="Svi instrumenti" />
            </SelectTrigger>
            <SelectContent className="rounded-md">
              <SelectItem value="all">Svi instrumenti</SelectItem>
              {instruments.map((inst) => (
                <SelectItem key={inst.id} value={inst.id}>
                  {inst.icon ? `${inst.icon} ` : ""}
                  {inst.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!isBands && (
          <>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Nivo
              </Label>
              <Select
                value={level}
                onValueChange={(val) => updateParams({ level: val === "all" ? null : val })}
              >
                <SelectTrigger className="rounded-md border-border bg-secondary/50 focus:ring-primary/30 focus:ring-2">
                  <SelectValue placeholder="Svi nivoi" />
                </SelectTrigger>
                <SelectContent className="rounded-md">
                  <SelectItem value="all">Svi nivoi</SelectItem>
                  {EXP_LEVELS.map((l) => (
                    <SelectItem key={l.value} value={l.value}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Sortiranje
              </Label>
              <Select value={sort} onValueChange={(val) => updateParams({ sort: val })}>
                <SelectTrigger className="rounded-md border-border bg-secondary/50 focus:ring-primary/30 focus:ring-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-md">
                  <SelectItem value="relevance">Relevantnost</SelectItem>
                  <SelectItem value="newest">Najnoviji</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </div>

      {/* Genre chips - pill style */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Žanrovi
        </Label>
        <div className="flex flex-wrap gap-2">
          {genres.map((genre) => {
            const isActive = selectedGenres.includes(genre.id);
            return (
              <button
                key={genre.id}
                type="button"
                onClick={() => toggleGenre(genre.id)}
                className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground border border-border hover:border-primary/40"
                }`}
              >
                {genre.name}
              </button>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}
