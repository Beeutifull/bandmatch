import { notFound } from "next/navigation";
import { getEventById } from "@/actions/events";
import { auth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import { RSVPButtons } from "./rsvp-buttons";
import { DeleteEventButton } from "./delete-button";

const EVENT_TYPE_LABELS: Record<string, string> = {
  JAM_SESSION: "Jam Session",
  REHEARSAL: "Proba",
  GIG: "Svirka",
  AUDITION: "Audicija",
  WORKSHOP: "Radionica",
};

const EVENT_TYPE_COLORS: Record<string, string> = {
  JAM_SESSION: "bg-purple-100 text-purple-800",
  REHEARSAL: "bg-blue-100 text-blue-800",
  GIG: "bg-green-100 text-green-800",
  AUDITION: "bg-orange-100 text-orange-800",
  WORKSHOP: "bg-yellow-100 text-yellow-800",
};

const RSVP_LABELS: Record<string, string> = {
  GOING: "Dolazi",
  INTERESTED: "Možda",
  NOT_GOING: "Ne dolazi",
};

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString("sr", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(date: Date) {
  return new Date(date).toLocaleTimeString("sr", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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
    <div className="max-w-3xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle className="text-2xl">{event.title}</CardTitle>
              <Badge
                variant="secondary"
                className={EVENT_TYPE_COLORS[event.type] || ""}
              >
                {EVENT_TYPE_LABELS[event.type] || event.type}
              </Badge>
            </div>
            {isCreator && <DeleteEventButton eventId={event.id} />}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="whitespace-pre-wrap">{event.description}</p>

          <Separator />

          <div className="grid gap-2 text-sm">
            <div>
              <span className="font-medium">Datum: </span>
              {formatDate(event.startsAt)}, {formatTime(event.startsAt)}
              {event.endsAt && ` — ${formatTime(event.endsAt)}`}
            </div>
            <div>
              <span className="font-medium">Lokacija: </span>
              {event.venue ? `${event.venue}, ` : ""}
              {event.city}
            </div>
            {event.maxAttendees && (
              <div>
                <span className="font-medium">Maks. učesnika: </span>
                {event.maxAttendees}
              </div>
            )}
            <div>
              <span className="font-medium">Organizator: </span>
              <Link
                href={`/profil/${event.creator.id}`}
                className="text-primary hover:underline"
              >
                {event.creator.name}
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* RSVP Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Prijavite se</CardTitle>
        </CardHeader>
        <CardContent>
          <RSVPButtons
            eventId={event.id}
            currentStatus={currentRSVP?.status || null}
          />
        </CardContent>
      </Card>

      {/* Attendees */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Učesnici</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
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
                        className="text-sm text-primary hover:underline"
                      >
                        {rsvp.user.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )
          )}
          {going.length === 0 &&
            interested.length === 0 &&
            notGoing.length === 0 && (
              <p className="text-muted-foreground text-sm">
                Još nema prijava.
              </p>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
