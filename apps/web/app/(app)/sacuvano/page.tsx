import { getSavedProfiles } from "@/actions/saved";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function SavedPage() {
  const savedProfiles = await getSavedProfiles();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Sačuvano</h1>
      {savedProfiles.length === 0 ? (
        <p className="text-muted-foreground">Nemaš sačuvanih profila.</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedProfiles.map(({ saved: user }) => {
            const isMusician = !!user.musicianProfile;
            const profile = user.musicianProfile ?? user.bandProfile;
            if (!profile) return null;

            return (
              <Card key={user.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={user.image ?? ""} />
                      <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {isMusician ? user.name : user.bandProfile?.name}
                      </p>
                      <p className="text-sm text-muted-foreground">{profile.city}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-3">
                    {(isMusician
                      ? user.musicianProfile!.genres
                      : user.bandProfile!.genres
                    )
                      .slice(0, 3)
                      .map((g) => (
                        <Badge key={g.genreId} variant="secondary" className="text-xs">
                          {g.genre.name}
                        </Badge>
                      ))}
                  </div>
                  <Button asChild variant="outline" size="sm" className="w-full mt-3">
                    <Link href={`/profil/${user.id}`}>Pogledaj profil</Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
