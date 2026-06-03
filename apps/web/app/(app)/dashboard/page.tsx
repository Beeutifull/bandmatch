import { Calendar, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getBandOpeningsInCity, getMyBands } from "@/actions/band";
import { getPendingInvites } from "@/actions/band-invite";
import { getUpcomingEventsInCity } from "@/actions/events";
import { InboxStrip } from "@/components/dashboard/inbox-strip";
import { MusicianCard } from "@/components/profile/musician-card";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getRecommendedMusicians } from "@/lib/matching";

const EVENT_TYPE_LABELS: Record<string, string> = {
  JAM_SESSION: "Jam Session",
  REHEARSAL: "Proba",
  GIG: "Svirka",
  AUDITION: "Audicija",
  WORKSHOP: "Radionica",
};

const EVENT_TYPE_BADGE: Record<string, string> = {
  JAM_SESSION: "bg-accent/20 text-accent",
  GIG: "bg-primary/20 text-primary",
  REHEARSAL: "bg-blue-500/20 text-blue-500",
  AUDITION: "bg-[#e7c021]/20 text-[#e7c021]",
  WORKSHOP: "bg-orange-500/20 text-orange-500",
};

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

// Landing-style glass surface (dashboard only): translucent gradient + blur,
// hover lift + lime glow. Mirrors the hero/grid card language.
const GLASS_CARD =
  "group rounded-2xl border border-border bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl transition-all duration-200 hover:border-[#88cb10]/50 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-14px_rgba(136,203,16,0.3)]";

function formatEventDate(date: Date) {
  return new Date(date).toLocaleDateString("sr-Latn", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatEventTime(date: Date) {
  return new Date(date).toLocaleTimeString("sr-Latn", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/prijava");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    include: {
      musicianProfile: {
        include: { instruments: true },
      },
      media: { select: { id: true }, take: 1 },
    },
  });

  if (!user) redirect("/prijava");
  if (!user.musicianProfile) redirect("/onboarding");

  const userId = user.id;
  const myCity = user.musicianProfile.city;
  const myInstrumentIds = user.musicianProfile.instruments.map((i) => i.instrumentId);
  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

  const [
    recommendations,
    upcomingEvents,
    bandOpenings,
    myBands,
    pendingInvites,
    unreadMessagesCount,
    newReviewsCount,
  ] = await Promise.all([
    getRecommendedMusicians(userId, 6),
    getUpcomingEventsInCity(myCity, 7, 4),
    getBandOpeningsInCity(myCity, myInstrumentIds, 4),
    getMyBands(),
    getPendingInvites(),
    (async () => {
      const userConvs = await db.conversationParticipant.findMany({
        where: { userId },
        select: { conversationId: true, lastReadAt: true },
      });
      if (userConvs.length === 0) return 0;
      const counts = await Promise.all(
        userConvs.map((c) =>
          db.message.count({
            where: {
              conversationId: c.conversationId,
              senderId: { not: userId },
              createdAt: { gt: c.lastReadAt ?? new Date(0) },
            },
          }),
        ),
      );
      return counts.reduce((sum, x) => sum + x, 0);
    })(),
    db.review.count({
      where: { reviewedId: userId, createdAt: { gte: twoWeeksAgo } },
    }),
  ]);

  const hasMedia = user.media.length > 0;

  return (
    <div className="relative isolate space-y-10 pb-12">
      {/* Full-bleed decorative backdrop (landing language). Negative insets cancel the
          (app) layout padding so it spans the whole main area — no visible box edges. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-4 -left-4 -right-4 sm:-left-6 sm:-right-6 lg:-left-10 lg:-right-10 h-[680px] -z-10"
        style={{
          background:
            "radial-gradient(55% 90% at 18% 0%, rgba(136,203,16,0.10), transparent 70%), radial-gradient(50% 90% at 82% 0%, rgba(195,111,239,0.12), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-4 -left-4 -right-4 sm:-left-6 sm:-right-6 lg:-left-10 lg:-right-10 h-[680px] -z-10"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(130,130,160,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(130,130,160,0.09) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "linear-gradient(to bottom, #000 0%, #000 28%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 0%, #000 28%, transparent 100%)",
        }}
      />

      {/* Welcome */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-black text-foreground tracking-tight">
          Dobrodošao,{" "}
          <span className="bg-gradient-to-r from-[#88cb10] to-[#c36fef] bg-clip-text text-transparent">
            {user.name}
          </span>
          ! 👋
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Pogledaj šta te čeka — nove prilike, događaji u tvom gradu i tvoji bendovi.
        </p>
      </div>

      {/* Inbox strip (conditional) */}
      <InboxStrip
        pendingInvitesCount={pendingInvites.length}
        unreadMessagesCount={unreadMessagesCount}
        newReviewsCount={newReviewsCount}
        currentUserId={userId}
      />

      {/* Profile completeness hint */}
      {!hasMedia && (
        <div className="rounded-2xl border-2 border-dashed border-border bg-card/50 p-6">
          <div className="flex items-start gap-3">
            <span className="text-2xl">📸</span>
            <div>
              <p className="text-sm text-muted-foreground">
                Tvoj profil nema medijski sadržaj. Dodaj slike, audio ili video da bi privukao više
                pažnje.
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

      {/* Recommended musicians (peer match) */}
      {recommendations.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">Preporučeni muzičari</h2>
            <Link
              href="/pretraga"
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
            >
              Vidi sve &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommendations.map((r) => (
              <MusicianCard
                key={r.userId}
                user={{
                  id: r.userId,
                  name: r.name,
                  image: r.image,
                  createdAt: r.createdAt,
                }}
                city={r.city}
                experienceLevel={r.experienceLevel}
                instruments={r.instruments}
                genres={r.genres}
                matchScore={Math.round(r.score)}
                variant="glass"
              />
            ))}
          </div>
        </section>
      )}

      {/* Events this week in my city */}
      {upcomingEvents.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">
              Događaji ove nedelje{myCity ? ` u ${myCity}` : ""}
            </h2>
            <Link
              href="/dogadjaji"
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
            >
              Vidi sve &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {upcomingEvents.map((e) => (
              <Link key={e.id} href={`/dogadjaji/${e.id}`}>
                <div className={`${GLASS_CARD} p-4 h-full space-y-2`}>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${EVENT_TYPE_BADGE[e.type] ?? ""}`}
                  >
                    {EVENT_TYPE_LABELS[e.type] ?? e.type}
                  </span>
                  <p className="font-semibold text-sm leading-snug line-clamp-2">{e.title}</p>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>
                      {formatEventDate(e.startsAt)} · {formatEventTime(e.startsAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {e.city}
                    </span>
                    <span>{e._count.rsvps} dolazi</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Moji bendovi */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Moji bendovi</h2>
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
                <div className={`${GLASS_CARD} p-4 space-y-3 h-full`}>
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
            <p className="text-muted-foreground mb-4">Nemaš još nijedan bend.</p>
            <Link
              href="/bend/novi"
              className="inline-flex items-center px-6 py-2.5 rounded-xl bg-accent text-accent-foreground font-semibold hover:opacity-90 transition-opacity"
            >
              Kreiraj svoj prvi bend
            </Link>
          </div>
        )}
      </section>

      {/* Band openings in my city */}
      {bandOpenings.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-foreground">
            Otvoreni poslovi u bendovima{myCity ? ` u ${myCity}` : ""}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {bandOpenings.map(({ band }) => (
              <Link key={band.id} href={`/bend/${band.id}`}>
                <div className={`${GLASS_CARD} p-4 h-full space-y-3`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold truncate">{band.name}</p>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {band._count.members} članova
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{band.city}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {band.instrumentNeeds.slice(0, 4).map((n) => (
                      <span
                        key={n.id}
                        className="text-xs font-medium bg-primary/15 text-primary rounded-full px-2.5 py-0.5"
                      >
                        Traži: {n.instrument.name}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
