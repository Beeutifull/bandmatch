"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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

  function toggleGenre(genreId: string) {
    const next = selectedGenres.includes(genreId)
      ? selectedGenres.filter((id) => id !== genreId)
      : [...selectedGenres, genreId];
    updateParams({ genres: next.length > 0 ? next.join(",") : null });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="search-q">Pretraga</Label>
          <Input
            id="search-q"
            placeholder="Ime, instrument, bio..."
            defaultValue={query}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                updateParams({ q: e.currentTarget.value || null });
              }
            }}
            onBlur={(e) => {
              if (e.target.value !== query) {
                updateParams({ q: e.target.value || null });
              }
            }}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="search-city">Grad</Label>
          <Input
            id="search-city"
            placeholder="npr. Beograd"
            defaultValue={city}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                updateParams({ city: e.currentTarget.value || null });
              }
            }}
            onBlur={(e) => {
              if (e.target.value !== city) {
                updateParams({ city: e.target.value || null });
              }
            }}
          />
        </div>

        <div className="space-y-2">
          <Label>Instrument</Label>
          <Select
            value={selectedInstrument}
            onValueChange={(val) =>
              updateParams({ instruments: val === "all" ? null : val })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Svi instrumenti" />
            </SelectTrigger>
            <SelectContent>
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

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-2">
            <Label>Nivo</Label>
            <Select
              value={level}
              onValueChange={(val) =>
                updateParams({ level: val === "all" ? null : val })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Svi nivoi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Svi nivoi</SelectItem>
                {EXP_LEVELS.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Sortiranje</Label>
            <Select
              value={sort}
              onValueChange={(val) => updateParams({ sort: val })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="relevance">Relevantnost</SelectItem>
                <SelectItem value="newest">Najnoviji</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Genre badges */}
      <div className="space-y-2">
        <Label>Žanrovi</Label>
        <div className="flex flex-wrap gap-1.5">
          {genres.map((genre) => (
            <Badge
              key={genre.id}
              variant={
                selectedGenres.includes(genre.id) ? "default" : "outline"
              }
              className="cursor-pointer text-xs px-2.5 py-1 transition-colors"
              onClick={() => toggleGenre(genre.id)}
            >
              {genre.name}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
