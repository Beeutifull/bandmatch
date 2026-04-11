"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface BandCardProps {
  user: { id: string; name: string; image: string | null; createdAt: Date };
  name: string;
  city: string;
  membersCount: number;
  genres: { genre: { name: string } }[];
  instrumentNeeds: {
    instrument: { name: string };
    urgency: string;
  }[];
}

const URGENCY_VARIANT: Record<string, "default" | "secondary" | "destructive"> = {
  LOW: "secondary",
  NORMAL: "default",
  HIGH: "destructive",
};

export function BandCard({
  user,
  name,
  city,
  membersCount,
  genres,
  instrumentNeeds,
}: BandCardProps) {
  return (
    <Link href={`/profil/${user.id}`}>
      <Card className="hover:shadow-md transition-shadow h-full">
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={user.image ?? ""} />
              <AvatarFallback>
                {name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{name}</p>
              <p className="text-sm text-muted-foreground">{city}</p>
            </div>
            <Badge variant="outline" className="text-xs shrink-0">
              {membersCount} {membersCount === 1 ? "član" : membersCount < 5 ? "člana" : "članova"}
            </Badge>
          </div>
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
          {instrumentNeeds.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground font-medium">Tražimo:</p>
              <div className="flex flex-wrap gap-1">
                {instrumentNeeds.map((need, i) => (
                  <Badge
                    key={i}
                    variant={URGENCY_VARIANT[need.urgency] ?? "default"}
                    className="text-xs"
                  >
                    {need.instrument.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
