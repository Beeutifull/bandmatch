import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventById } from "@/actions/events";
import { ReportButton } from "@/components/profile/report-button";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
import { UserAvatar } from "@/components/shared/user-avatar";
import { auth } from "@/lib/auth";
import { DeleteEventButton } from "./delete-button";
import { RSVPButtons } from "./rsvp-buttons";

const EVENT_TYPE_LABELS: Record<string, string> = {
  JAM_SESSION: "Jam Session",
  REHEARSAL: "Proba",
  GIG: "Svirka",
  AUDITION: "Audicija",
  WORKSHOP: "Radionica",
};

const EVENT_TYPE_BADGE_COLORS: Record<string, string> = {
  JAM_SESSION: "bg-accent/20 text-accent",
  GIG: "bg-primary/20 text-primary",
  REHEARSAL: "bg-blue-500/20 text-blue-500",
  AUDITION: "bg-[#e7c021]/20 text-[#e7c021]",
  WORKSHOP: "bg-orange-500/20 text-orange-500",
};

const RSVP_LABELS: Record<string, string> = {
  GOING: "Dolazi",
  INTERESTED: "Možda",
  NOT_GOING: "Ne dolazi",
};

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString("sr-Latn", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(date: Date) {
  return new Date(date).toLocaleTimeString("sr-Latn", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [event, session] = await Promise.all([getEventById(id), auth()]);

  if (!event) notFound();

  const currentUserId = session?.user?.id;
  const isCreator = currentUserId === event.creatorId;
  const currentRSVP = event.rsvps.find((r) => r.userId === currentUserId);

  const going = event.rsvps.filter((r) => r.status === "GOING");
  const interested = event.rsvps.filter((r) => r.status === "INTERESTED");
  const notGoing = event.rsvps.filter((r) => r.status === "NOT_GOING");

  return (
    <div className="relative isolate">
      <GlassBackdrop />
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Cancellation banner */}
        {event.cancelledAt ? (
          <div className="bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-400 rounded-md p-3 mb-4">
            <p className="font-medium">
              {event.cancelledById === event.creatorId
                ? "Događaj je otkazan."
                : "Događaj je otkazan od strane administracije."}
            </p>
            {event.cancelledReason ? (
              <p className="text-sm mt-1">Razlog: {event.cancelledReason}</p>
            ) : null}
          </div>
        ) : null}

        {/* Main Event Card */}
        <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl overflow-hidden">
          <div className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${EVENT_TYPE_BADGE_COLORS[event.type] || ""}`}
                >
                  {EVENT_TYPE_LABELS[event.type] || event.type}
                </span>
                <h1 className="text-2xl font-bold">{event.title}</h1>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isCreator && <DeleteEventButton eventId={event.id} />}
                {currentUserId && !isCreator && (
                  <ReportButton
                    target={{ type: "EVENT", eventId: event.id, ownerId: event.creatorId }}
                    triggerVariant="menu-item"
                  />
                )}
              </div>
            </div>

            <p className="whitespace-pre-wrap text-muted-foreground">{event.description}</p>

            <hr className="border-border" />

            <div className="grid gap-3 text-sm">
              <div>
                <span className="font-medium text-muted-foreground">Datum: </span>
                <span className="text-lg font-semibold">
                  {formatDate(event.startsAt)}, {formatTime(event.startsAt)}
                  {event.endsAt && ` — ${formatTime(event.endsAt)}`}
                </span>
              </div>
              <div>
                <span className="font-medium text-muted-foreground">Lokacija: </span>
                {event.venue ? `${event.venue}, ` : ""}
                {event.city}
              </div>
              {event.maxAttendees && (
                <div>
                  <span className="font-medium text-muted-foreground">Maks. učesnika: </span>
                  {event.maxAttendees}
                </div>
              )}
              <div>
                <span className="font-medium text-muted-foreground">Organizator: </span>
                <Link
                  href={
                    event.creator.staffSchool
                      ? `/skola/${event.creator.staffSchool.slug}`
                      : `/profil/${event.creator.id}`
                  }
                  className="text-primary font-medium hover:underline"
                >
                  {event.creator.staffSchool?.name ?? event.creator.name}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* RSVP Section */}
        <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold">Prijavite se</h2>
          <RSVPButtons
            eventId={event.id}
            currentStatus={currentRSVP?.status || null}
            disabled={!!event.cancelledAt || new Date(event.startsAt) < new Date()}
            disabledReason={
              event.cancelledAt
                ? "Događaj je otkazan — prijave nisu moguće."
                : new Date(event.startsAt) < new Date()
                  ? "Događaj je prošao — prijave nisu moguće."
                  : undefined
            }
          />
        </div>

        {/* Attendees */}
        <div className="bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold">Učesnici</h2>
          <div className="space-y-4">
            {[
              { label: RSVP_LABELS.GOING, list: going },
              { label: RSVP_LABELS.INTERESTED, list: interested },
              { label: RSVP_LABELS.NOT_GOING, list: notGoing },
            ].map(
              ({ label, list }) =>
                list.length > 0 && (
                  <div key={label}>
                    <h3 className="font-medium text-sm text-muted-foreground mb-2">
                      {label} ({list.length})
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {list.map((rsvp) => (
                        <Link
                          key={rsvp.userId}
                          href={`/profil/${rsvp.userId}`}
                          className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-sm hover:bg-muted/80 transition-colors"
                        >
                          <UserAvatar
                            name={rsvp.user.name}
                            image={rsvp.user.image}
                            className="h-6 w-6"
                            fallbackClassName="text-[10px]"
                          />
                          <span className="text-primary font-medium">{rsvp.user.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ),
            )}
            {going.length === 0 && interested.length === 0 && notGoing.length === 0 && (
              <p className="text-muted-foreground text-sm">Još nema prijava.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
