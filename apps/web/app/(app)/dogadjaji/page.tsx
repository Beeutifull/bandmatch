import Link from "next/link";
import { getEvents } from "@/actions/events";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const city = (params.city as string) || undefined;
  const type = (params.type as string) || undefined;

  const events = await getEvents({ city, type });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Događaji</h1>
        <Button asChild>
          <Link href="/dogadjaji/novi">Kreiraj događaj</Link>
        </Button>
      </div>

      {/* Filters */}
      <form className="flex gap-4 flex-wrap">
        <Input
          name="city"
          placeholder="Filtriraj po gradu..."
          defaultValue={city}
          className="max-w-[200px]"
        />
        <Select name="type" defaultValue={type || "all"}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Tip događaja" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Svi tipovi</SelectItem>
            {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" variant="secondary">
          Filtriraj
        </Button>
      </form>

      {/* Events Grid */}
      {events.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">
          Nema pronađenih događaja.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <Link key={event.id} href={`/dogadjaji/${event.id}`}>
              <Card className="hover:shadow-md transition-shadow h-full">
                <CardContent className="pt-6 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-lg leading-tight">
                      {event.title}
                    </h2>
                    <Badge
                      variant="secondary"
                      className={EVENT_TYPE_COLORS[event.type] || ""}
                    >
                      {EVENT_TYPE_LABELS[event.type] || event.type}
                    </Badge>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {formatDate(event.startsAt)}, {formatTime(event.startsAt)}
                  </p>

                  <p className="text-sm">
                    {event.venue ? `${event.venue}, ` : ""}
                    {event.city}
                  </p>

                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>{event._count.rsvps} dolazi</span>
                    <span>{event.creator.name}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
