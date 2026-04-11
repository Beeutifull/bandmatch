import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getMatchesForMusician } from "@/lib/matching";
import Link from "next/link";
import { Star, MessageCircle, Eye, MapPin, Users } from "lucide-react";
import { getMyBands } from "@/actions/band";

const INSTRUMENT_EMOJI: Record<string, string> = {
  gitara: "🎸",
  guitar: "🎸",
  bas: "🎸",
  bass: "🎸",
  bubnjevi: "🥁",
  drums: "🥁",
  klavijature: "🎹",
  keyboard: "🎹",
  piano: "🎹",
  vokal: "🎤",
  vocals: "🎤",
  violina: "🎻",
  violin: "🎻",
  saksofon: "🎷",
  saxophone: "🎷",
  truba: "🎺",
  trumpet: "🎺",
};

function getInstrumentEmoji(name?: string): string {
  if (!name) return "🎵";
  const key = name.toLowerCase();
  for (const [k, v] of Object.entries(INSTRUMENT_EMOJI)) {
    if (key.includes(k)) return v;
  }
  return "🎵";
}

const GENRE_COLORS: string[] = [
  "bg-purple-500/20 text-purple-300",
  "bg-pink-500/20 text-pink-300",
  "bg-blue-500/20 text-blue-300",
  "bg-emerald-500/20 text-emerald-300",
  "bg-amber-500/20 text-amber-300",
  "bg-rose-500/20 text-rose-300",
];

function genreColor(index: number): string {
  return GENRE_COLORS[index % GENRE_COLORS.length];
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    include: {
      musicianProfile: true,
      media: { select: { id: true }, take: 1 },
    },
  });

  if (!user) redirect("/prijava");

  const hasProfile = !!user.musicianProfile;

  if (!hasProfile) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-24 px-4">
        <div className="text-6xl mb-6">🎶</div>
        <h1 className="text-3xl font-bold text-foreground mb-3">
          Dobrodošao, <span className="text-accent">{user.name}</span>! 👋
        </h1>
        <p className="text-muted-foreground text-lg max-w-md mb-8">
          Napravi profil da bi mogao da pronađeš muzičare i bendove u svom gradu.
        </p>
        <Link
          href="/profil/izmeni"
          className="inline-flex items-center px-8 py-3 rounded-xl bg-accent text-accent-foreground font-semibold text-lg hover:opacity-90 transition-opacity"
        >
          Napravi profil
        </Link>
      </div>
    );
  }

  // Get matches
  let matches: { userId: string; score: number }[] = [];
  if (user.musicianProfile) {
    matches = await getMatchesForMusician(user.musicianProfile.id, 6);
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
  const myCity = user.musicianProfile?.city;
  const newInCity = myCity
    ? await db.user.findMany({
        where: {
          id: { not: user.id },
          musicianProfile: {
            city: { equals: myCity, mode: "insensitive" },
          },
        },
        include: {
          musicianProfile: {
            include: { genres: { include: { genre: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 4,
      })
    : [];

  const myBands = await getMyBands();

  const hasMedia = user.media.length > 0;

  return (
    <div className="space-y-10 pb-12">
      {/* Welcome header */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground">
          Dobrodošao, <span className="text-accent">{user.name}</span>! 👋
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Imaš{" "}
          <span className="font-semibold text-primary">
            {matches.length} novih match-ova
          </span>{" "}
          i{" "}
          <span className="font-semibold text-primary">
            {unreadCount} nepročitanih poruka
          </span>
        </p>
      </div>

      {/* Stats cards - 4 column grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Recommendations */}
        <div className="rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/40">
          <Star className="h-4 w-4 text-muted-foreground mb-1" />
          <p className="text-sm text-muted-foreground mb-1">Preporuke</p>
          <p className="text-3xl font-bold text-purple-400">
            {matches.length}
          </p>
          {matches.length > 0 && (
            <p className="text-xs text-purple-400/70 mt-1">
              +{matches.length} novih
            </p>
          )}
        </div>

        {/* Messages */}
        <div className="rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/40">
          <MessageCircle className="h-4 w-4 text-muted-foreground mb-1" />
          <p className="text-sm text-muted-foreground mb-1">Poruke</p>
          <p className="text-3xl font-bold text-green-400">{unreadCount}</p>
          {unreadCount > 0 && (
            <p className="text-xs text-green-400/70 mt-1">
              +{unreadCount} novih
            </p>
          )}
        </div>

        {/* Profile views (placeholder) */}
        <div className="rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/40">
          <Eye className="h-4 w-4 text-muted-foreground mb-1" />
          <p className="text-sm text-muted-foreground mb-1">Pregledi profila</p>
          <p className="text-3xl font-bold text-amber-400">--</p>
          <p className="text-xs text-amber-400/70 mt-1">uskoro</p>
        </div>

        {/* City */}
        <div className="rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/40">
          <MapPin className="h-4 w-4 text-muted-foreground mb-1" />
          <p className="text-sm text-muted-foreground mb-1">U tvom gradu</p>
          <p className="text-3xl font-bold text-primary">{newInCity.length}</p>
          {newInCity.length > 0 && (
            <p className="text-xs text-primary/70 mt-1">
              +{newInCity.length} novih
            </p>
          )}
        </div>
      </div>

      {/* Profile completeness hint */}
      {!hasMedia && (
        <div className="rounded-2xl border-2 border-dashed border-border bg-card/50 p-6">
          <div className="flex items-start gap-3">
            <span className="text-2xl">📸</span>
            <div>
              <p className="text-sm text-muted-foreground">
                Tvoj profil nema medijski sadržaj. Dodaj slike, audio ili video
                da bi privukao više pažnje.
              </p>
              <Link
                href="/profil/izmeni"
                className="inline-flex items-center mt-3 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
              >
                Dopuni profil &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Recommendations */}
      {sortedMatchProfiles.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-primary">
              Preporučeno za tebe
            </h2>
            <Link
              href="/pretraga"
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
            >
              Vidi sve &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {sortedMatchProfiles.map(({ profile, score }) => {
              if (!profile) return null;
              const mp = profile.musicianProfile;
              const displayName = profile.name;
              const city = mp?.city;
              const genres = (mp?.genres?.map((g) => g.genre.name) ?? []).slice(0, 3);
              const initials = displayName
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              const primaryInstrument = mp?.instruments?.[0]?.instrument?.name;
              const emoji = getInstrumentEmoji(primaryInstrument);

              return (
                <Link key={profile.id} href={`/profil/${profile.id}`}>
                  <div className="group rounded-2xl border border-border bg-card overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/40 h-full">
                    {/* Gradient cover with instrument emoji */}
                    <div className="relative h-24 bg-gradient-to-br from-purple-600/40 via-primary/30 to-pink-600/30 flex items-center justify-center">
                      <span className="text-4xl opacity-60 group-hover:opacity-90 transition-opacity">
                        {emoji}
                      </span>
                      {/* Match % badge */}
                      <div className="absolute top-3 right-3 bg-primary/90 text-primary-foreground text-xs font-bold px-2.5 py-1 rounded-full backdrop-blur-sm">
                        {Math.round(score)}%
                      </div>
                    </div>

                    <div className="p-4 pt-0">
                      {/* Avatar overlapping the gradient */}
                      <div className="relative -mt-7 mb-3">
                        {profile.image ? (
                          <img
                            src={profile.image}
                            alt={displayName}
                            className="w-14 h-14 rounded-full border-4 border-card object-cover"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-full border-4 border-card bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm">
                            {initials}
                          </div>
                        )}
                      </div>

                      <p className="font-semibold text-primary truncate">
                        {displayName}
                      </p>
                      {city && (
                        <p className="text-sm text-muted-foreground mt-0.5">
                          📍 {city}
                        </p>
                      )}

                      {/* Genre tags */}
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {genres.map((g, i) => (
                          <span
                            key={g}
                            className={`text-xs font-medium px-2.5 py-1 rounded-full ${genreColor(i)}`}
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Moji bendovi */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-primary">Moji bendovi</h2>
          <Link
            href="/bend"
            className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
          >
            Vidi sve &rarr;
          </Link>
        </div>
        {myBands.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {myBands.map((band) => (
              <Link key={band.id} href={`/bend/${band.id}`}>
                <div className="group rounded-2xl border border-border bg-card p-4 space-y-3 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/40 h-full">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white font-bold text-lg">
                      {band.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{band.name}</p>
                      <p className="text-xs text-muted-foreground">{band.city}</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Users className="h-3.5 w-3.5" /> {band._count.members}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {band.genres.slice(0, 3).map((g, i) => (
                      <span
                        key={i}
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${genreColor(i)}`}
                      >
                        {g.genre.name}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-border bg-card/50 p-8 text-center">
            <p className="text-muted-foreground mb-4">
              Nemaš još nijedan bend.
            </p>
            <Link
              href="/bend/novi"
              className="inline-flex items-center px-6 py-2.5 rounded-xl bg-accent text-accent-foreground font-semibold hover:opacity-90 transition-opacity"
            >
              Kreiraj svoj prvi bend
            </Link>
          </div>
        )}
      </section>

      {/* New in your city */}
      {newInCity.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-primary">
            Novo u tvom gradu {myCity && `(${myCity})`}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {newInCity.map((person) => {
              const mp = person.musicianProfile;
              const displayName = person.name;
              const genres = (mp?.genres?.map((g) => g.genre.name) ?? []).slice(0, 2);
              const initials = displayName
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

              return (
                <Link key={person.id} href={`/profil/${person.id}`}>
                  <div className="group rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/40 h-full">
                    <div className="flex items-center gap-3">
                      {person.image ? (
                        <img
                          src={person.image}
                          alt={displayName}
                          className="w-11 h-11 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-xs">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-primary truncate text-sm">
                          {displayName}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {genres.map((g, i) => (
                            <span
                              key={g}
                              className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${genreColor(i)}`}
                            >
                              {g}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
