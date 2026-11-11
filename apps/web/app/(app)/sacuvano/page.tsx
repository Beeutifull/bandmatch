import { Bookmark, Search } from "lucide-react";
import Link from "next/link";
import { SaveButton } from "@/components/profile/save-button";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import { getSavedProfiles } from "@/lib/saved";

export default async function SavedPage() {
  const session = await auth();
  const savedProfiles = session?.user ? await getSavedProfiles(session.user.id) : [];

  return (
    <div className="relative isolate space-y-6">
      <GlassBackdrop />
      <h1 className="text-2xl font-bold">Sačuvano</h1>
      {savedProfiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
          <div className="rounded-full bg-muted p-6">
            <Bookmark className="h-10 w-10 text-muted-foreground" />
          </div>
          <p className="text-lg font-medium text-muted-foreground">Nemaš sačuvanih profila</p>
          <Button asChild variant="outline" className="border-primary/30 text-primary">
            <Link href="/pretraga">
              <Search className="h-4 w-4 mr-1.5 inline" />
              Pretraži muzičare
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedProfiles.map(({ saved: user }) => {
            const profile = user.musicianProfile;
            if (!profile) return null;

            return (
              <div
                key={user.id}
                className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-4 transition-all duration-200 hover:border-[#88cb10]/50 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-14px_rgba(136,203,16,0.3)]"
              >
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={user.name}
                    image={user.image}
                    className="h-12 w-12 rounded-xl"
                    fallbackClassName="rounded-xl"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{profile.city}</p>
                  </div>
                  {/* Uklanjanje iz sačuvanih bez odlaska na profil. */}
                  <SaveButton userId={user.id} initialSaved />
                </div>
                <div className="flex flex-wrap gap-1 mt-3">
                  {profile.genres.slice(0, 3).map((g) => (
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
