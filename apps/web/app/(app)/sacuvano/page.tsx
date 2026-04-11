import { getSavedProfiles } from "@/actions/saved";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Bookmark, Search } from "lucide-react";

export default async function SavedPage() {
  const savedProfiles = await getSavedProfiles();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Sačuvano</h1>
      {savedProfiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
          <div className="rounded-full bg-muted p-6">
            <Bookmark className="h-10 w-10 text-muted-foreground" />
          </div>
          <p className="text-lg font-medium text-muted-foreground">
            Nemaš sačuvanih profila
          </p>
          <Button asChild variant="outline" className="border-primary/30 text-primary">
            <Link href="/pretraga"><Search className="h-4 w-4 mr-1.5 inline" />Pretraži muzičare</Link>
          </Button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedProfiles.map(({ saved: user }) => {
            const isMusician = !!user.musicianProfile;
            const profile = user.musicianProfile ?? user.bandProfile;
            if (!profile) return null;

            return (
              <div
                key={user.id}
                className="bg-card border border-border rounded-2xl p-4 transition-all hover:-translate-y-1 hover:shadow-lg hover:border-primary/40"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12 rounded-xl">
                    <AvatarImage src={user.image ?? ""} className="rounded-xl" />
                    <AvatarFallback className="rounded-xl bg-gradient-to-br from-primary/60 to-primary text-primary-foreground font-bold">
                      {user.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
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
                      <Badge
                        key={g.genreId}
                        variant="secondary"
                        className="text-xs bg-secondary text-secondary-foreground"
                      >
                        {g.genre.name}
                      </Badge>
                    ))}
                </div>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="w-full mt-3 border-primary/30 text-primary"
                >
                  <Link href={`/profil/${user.id}`}>Pogledaj profil</Link>
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
