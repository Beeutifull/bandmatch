"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { toggleRSVP } from "@/actions/events";

const RSVP_OPTIONS = [
  { status: "GOING" as const, label: "Dolazim", variant: "default" as const },
  { status: "INTERESTED" as const, label: "Možda", variant: "secondary" as const },
  { status: "NOT_GOING" as const, label: "Ne dolazim", variant: "outline" as const },
];

export function RSVPButtons({
  eventId,
  currentStatus,
}: {
  eventId: string;
  currentStatus: string | null;
}) {
  const [isPending, startTransition] = useTransition();

  function handleRSVP(status: "GOING" | "INTERESTED" | "NOT_GOING") {
    startTransition(async () => {
      const result = await toggleRSVP(eventId, status);
      if (result.error) {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="flex gap-2 flex-wrap">
      {RSVP_OPTIONS.map((opt) => (
        <Button
          key={opt.status}
          variant={currentStatus === opt.status ? "default" : opt.variant}
          onClick={() => handleRSVP(opt.status)}
          disabled={isPending}
          className={currentStatus === opt.status ? "ring-2 ring-primary ring-offset-2" : ""}
        >
          {opt.label}
        </Button>
      ))}
    </div>
  );
}
