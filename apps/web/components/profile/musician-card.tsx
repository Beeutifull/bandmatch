"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface MusicianCardProps {
  user: { id: string; name: string; image: string | null; createdAt: Date };
  city: string;
  experienceLevel: string;
  instruments: { instrument: { name: string }; isPrimary: boolean }[];
  genres: { genre: { name: string } }[];
}

const EXP_LABELS: Record<string, string> = {
  BEGINNER: "Početnik",
  INTERMEDIATE: "Srednji nivo",
  ADVANCED: "Napredni",
  PROFESSIONAL: "Profesionalac",
};

export function MusicianCard({
  user,
  city,
  experienceLevel,
  instruments,
  genres,
}: MusicianCardProps) {
  const primary = instruments.find((i) => i.isPrimary);

  return (
    <Link href={`/profil/${user.id}`}>
      <Card className="hover:shadow-md transition-shadow h-full">
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={user.image ?? ""} />
              <AvatarFallback>
                {user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{user.name}</p>
              <p className="text-sm text-muted-foreground">{city}</p>
            </div>
            <Badge variant="outline" className="text-xs shrink-0">
              {EXP_LABELS[experienceLevel] ?? experienceLevel}
            </Badge>
          </div>
          {primary && <Badge>{primary.instrument.name}</Badge>}
          <div className="flex flex-wrap gap-1">
            {genres.slice(0, 3).map((g, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {g.genre.name}
              </Badge>
            ))}
            {genres.length > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{genres.length - 3}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
