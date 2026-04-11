import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getMatchesForMusician, getMatchesForBand } from "@/lib/matching";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    include: {
      musicianProfile: true,
      bandProfile: true,
      media: { select: { id: true }, take: 1 },
    },
  });

  if (!user) redirect("/prijava");

  const hasProfile = user.musicianProfile || user.bandProfile;

  if (!hasProfile) {
    return (
      <div className="max-w-xl mx-auto text-center space-y-4 py-12">
        <h1 className="text-2xl font-bold">Dobrodošao, {user.name}!</h1>
        <p className="text-muted-foreground">
          Napravi profil da bi mogao da pronađeš muzičare i bendove.
        </p>
        <Button asChild>
          <Link href="/profil/izmeni">Napravi profil</Link>
        </Button>
      </div>
    );
  }

  // Get matches
  let matches: { userId: string; score: number }[] = [];
  if (user.musicianProfile) {
    matches = await getMatchesForMusician(user.musicianProfile.id, 6);
  } else if (user.bandProfile) {
    matches = await getMatchesForBand(user.bandProfile.id, 6);
  }

  // Get match user profiles for display
  const matchUserIds = matches.map((m) => m.userId);
  const matchProfiles =
    matchUserIds.length > 0
      ? await db.user.findMany({
          where: { id: { in: matchUserIds } },
          include: {
            musicianProfile: {
              include: {
                instruments: { include: { instrument: true } },
                genres: { include: { genre: true } },
              },
            },
            bandProfile: {
              include: {
                genres: { include: { genre: true } },
                instrumentNeeds: { include: { instrument: true } },
              },
            },
          },
        })
      : [];

  // Build a lookup for easy access
  const profileMap = new Map(matchProfiles.map((p) => [p.id, p]));

  // Sort match profiles in score order
  const sortedMatchProfiles = matches
    .map((m) => ({ ...m, profile: profileMap.get(m.userId) }))
    .filter((m) => m.profile);

  // Unread messages count
  const unreadCount = await db.message.count({
    where: {
      conversation: {
        participants: {
          some: { userId: user.id },
        },
      },
      senderId: { not: user.id },
      createdAt: {
        gt:
          (
            await db.conversationParticipant.findFirst({
              where: { userId: user.id },
              orderBy: { lastReadAt: "desc" },
              select: { lastReadAt: true },
            })
          )?.lastReadAt ?? new Date(0),
      },
    },
  });

  // New in your city
  const myCity = user.musicianProfile?.city ?? user.bandProfile?.city;
  const newInCity = myCity
    ? await db.user.findMany({
        where: {
          id: { not: user.id },
          OR: [
            {
              musicianProfile: {
                city: { equals: myCity, mode: "insensitive" },
              },
            },
            {
              bandProfile: {
                city: { equals: myCity, mode: "insensitive" },
              },
            },
          ],
        },
        include: {
          musicianProfile: {
            include: { genres: { include: { genre: true } } },
          },
          bandProfile: {
            include: { genres: { include: { genre: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 4,
      })
    : [];

  const hasMedia = user.media.length > 0;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Dobrodošao, {user.name}!</h1>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Preporuke
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{matches.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Nepročitane poruke
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{unreadCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Profile completeness hint */}
      {!hasMedia && (
        <Card className="border-dashed">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">
              Tvoj profil nema medijski sadržaj. Dodaj slike, audio ili video da
              bi privukao više pažnje.{" "}
              <Link
                href="/profil/izmeni"
                className="underline font-medium text-foreground"
              >
                Dopuni profil
              </Link>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {sortedMatchProfiles.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Preporučeno za tebe</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedMatchProfiles.map(({ profile, score }) => {
              if (!profile) return null;
              const mp = profile.musicianProfile;
              const bp = profile.bandProfile;
              const displayName = bp?.name ?? profile.name;
              const city = mp?.city ?? bp?.city;
              const genres = [
                ...(mp?.genres?.map((g) => g.genre.name) ?? []),
                ...(bp?.genres?.map((g) => g.genre.name) ?? []),
              ].slice(0, 3);
              const initials = displayName
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

              return (
                <Link key={profile.id} href={`/profil/${profile.id}`}>
                  <Card className="hover:shadow-md transition-shadow h-full">
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage
                            src={profile.image ?? undefined}
                            alt={displayName}
                          />
                          <AvatarFallback>{initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{displayName}</p>
                          {city && (
                            <p className="text-sm text-muted-foreground">
                              {city}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1 mt-2">
                            {genres.map((g) => (
                              <Badge key={g} variant="secondary" className="text-xs">
                                {g}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <Badge variant="outline" className="shrink-0">
                          {Math.round(score)}%
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* New in your city */}
      {newInCity.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Novo u tvom gradu</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {newInCity.map((person) => {
              const mp = person.musicianProfile;
              const bp = person.bandProfile;
              const displayName = bp?.name ?? person.name;
              const genres = [
                ...(mp?.genres?.map((g) => g.genre.name) ?? []),
                ...(bp?.genres?.map((g) => g.genre.name) ?? []),
              ].slice(0, 3);
              const initials = displayName
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

              return (
                <Link key={person.id} href={`/profil/${person.id}`}>
                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage
                            src={person.image ?? undefined}
                            alt={displayName}
                          />
                          <AvatarFallback>{initials}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{displayName}</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {genres.map((g) => (
                              <Badge key={g} variant="secondary" className="text-xs">
                                {g}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
