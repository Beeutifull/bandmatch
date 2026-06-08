"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { toggleRSVP } from "@/actions/events";

const RSVP_OPTIONS = [
  {
    status: "GOING" as const,
    label: "Dolazim",
    base: "bg-accent text-accent-foreground font-medium",
  },
  {
    status: "INTERESTED" as const,
    label: "Možda",
    base: "bg-[#e7c021]/10 text-[#e7c021] border border-[#e7c021]/30 font-medium",
  },
  {
    status: "NOT_GOING" as const,
    label: "Ne dolazim",
    base: "bg-muted text-muted-foreground font-medium",
  },
];

export function RSVPButtons({
  eventId,
  currentStatus,
  disabled = false,
  disabledReason,
}: {
  eventId: string;
  currentStatus: string | null;
  disabled?: boolean;
  disabledReason?: string;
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
    <div className="space-y-2">
      <div className="flex gap-2 flex-wrap">
        {RSVP_OPTIONS.map((opt) => (
          <button
            key={opt.status}
            onClick={() => handleRSVP(opt.status)}
            disabled={isPending || disabled}
            className={`inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm transition-all ${opt.base} ${
              currentStatus === opt.status
                ? "ring-2 ring-offset-2 ring-offset-background ring-primary"
                : "hover:opacity-80"
            } disabled:opacity-50 disabled:pointer-events-none`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {disabled && disabledReason && (
        <p className="text-sm text-muted-foreground">{disabledReason}</p>
      )}
    </div>
  );
}
