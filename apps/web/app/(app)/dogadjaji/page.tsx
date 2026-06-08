import { Filter, Plus } from "lucide-react";
import Link from "next/link";
import { getEvents } from "@/actions/events";
import { GlassBackdrop } from "@/components/shared/glass-backdrop";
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

const EVENT_TYPE_BORDER_COLORS: Record<string, string> = {
  JAM_SESSION: "border-l-accent",
  GIG: "border-l-primary",
  REHEARSAL: "border-l-blue-500",
  AUDITION: "border-l-[#e7c021]",
  WORKSHOP: "border-l-orange-500",
};

const EVENT_TYPE_BADGE_COLORS: Record<string, string> = {
  JAM_SESSION: "bg-accent/20 text-accent",
  GIG: "bg-primary/20 text-primary",
  REHEARSAL: "bg-blue-500/20 text-blue-500",
  AUDITION: "bg-[#e7c021]/20 text-[#e7c021]",
  WORKSHOP: "bg-orange-500/20 text-orange-500",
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
    <div className="relative isolate space-y-6">
      <GlassBackdrop />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Događaji</h1>
        <Link
          href="/dogadjaji/novi"
          className="inline-flex items-center justify-center bg-accent text-accent-foreground font-semibold rounded-xl px-5 py-2.5 text-sm transition-colors hover:bg-accent/90"
        >
          <Plus className="h-4 w-4 mr-1.5 inline" />
          Kreiraj događaj
        </Link>
      </div>

      {/* Filters */}
      <form className="flex gap-4 flex-wrap">
        <Input
          name="city"
          placeholder="Filtriraj po gradu..."
          defaultValue={city}
          className="max-w-[200px] rounded-xl focus-visible:ring-primary"
        />
        <Select name="type" defaultValue={type || "all"}>
          <SelectTrigger className="w-[180px] rounded-xl focus:ring-primary">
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
        <button
          type="submit"
          className="inline-flex items-center justify-center rounded-xl border border-border bg-muted px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/80"
        >
          <Filter className="h-4 w-4 mr-1.5 inline" />
          Filtriraj
        </button>
      </form>

      {/* Events Grid */}
      {events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-12 w-12 mb-4 opacity-40"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <p className="text-sm">Nema pronađenih događaja.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <Link key={event.id} href={`/dogadjaji/${event.id}`}>
              <div
                className={`bg-gradient-to-br from-foreground/[0.08] to-foreground/[0.02] backdrop-blur-xl border border-border rounded-2xl border-l-4 ${EVENT_TYPE_BORDER_COLORS[event.type] || ""} transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_40px_-14px_rgba(136,203,16,0.3)] h-full p-5 space-y-3`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-lg leading-tight">{event.title}</h2>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${EVENT_TYPE_BADGE_COLORS[event.type] || ""}`}
                  >
                    {EVENT_TYPE_LABELS[event.type] || event.type}
                  </span>
                </div>

                <p className="text-sm font-semibold text-primary">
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
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
