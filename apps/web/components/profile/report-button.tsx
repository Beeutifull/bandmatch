"use client";

import { Flag, MoreHorizontal } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createReport } from "@/actions/reports";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ReportTargetType } from "@prisma/client";

type ReportTarget =
  | { type: "USER"; userId: string }
  | { type: "MEDIA"; mediaId: string; ownerId: string }
  | { type: "REVIEW"; reviewId: string; ownerId: string }
  | { type: "EVENT"; eventId: string; ownerId: string };

interface ReportButtonProps {
  target: ReportTarget;
  /** "icon" = stand-alone Flag icon button. "menu-item" = render kao dropdown menu item za korišćenje unutar tuđeg dropdown-a. */
  triggerVariant?: "icon" | "menu-item";
}

const REASONS = [
  { value: "SPAM", label: "Spam" },
  { value: "HARASSMENT", label: "Uznemiravanje" },
  { value: "FAKE_PROFILE", label: "Lažni profil" },
  { value: "INAPPROPRIATE_CONTENT", label: "Neprimereni sadržaj" },
  { value: "OTHER", label: "Drugo" },
] as const;

const TITLE_BY_TYPE: Record<ReportTarget["type"], string> = {
  USER: "Prijavi korisnika",
  MEDIA: "Prijavi sliku ili video",
  REVIEW: "Prijavi recenziju",
  EVENT: "Prijavi događaj",
};

function unpackTarget(target: ReportTarget): {
  reportedId: string;
  targetType: ReportTargetType;
  targetId: string;
} {
  switch (target.type) {
    case "USER":
      return { reportedId: target.userId, targetType: "USER", targetId: target.userId };
    case "MEDIA":
      return { reportedId: target.ownerId, targetType: "MEDIA", targetId: target.mediaId };
    case "REVIEW":
      return { reportedId: target.ownerId, targetType: "REVIEW", targetId: target.reviewId };
    case "EVENT":
      return { reportedId: target.ownerId, targetType: "EVENT", targetId: target.eventId };
  }
}

export function ReportButton({ target, triggerVariant = "icon" }: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    if (!reason) {
      toast.error("Izaberi razlog prijave");
      return;
    }
    const { reportedId, targetType, targetId } = unpackTarget(target);
    startTransition(async () => {
      try {
        const result = await createReport({
          reportedId,
          reason,
          details: details || undefined,
          targetType,
          targetId,
        });
        if ("error" in result) {
          toast.error(result.error);
          return;
        }
        toast.success("Prijava je uspešno poslata");
        setOpen(false);
        setReason("");
        setDetails("");
      } catch {
        toast.error("Greška pri slanju prijave. Pokušaj ponovo.");
      }
    });
  }

  const dialog = (
    <Dialog open={open} onOpenChange={setOpen}>
      {triggerVariant === "icon" && (
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Prijavi">
            <Flag className="h-5 w-5" />
          </Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{TITLE_BY_TYPE[target.type]}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Select value={reason} onValueChange={setReason}>
            <SelectTrigger>
              <SelectValue placeholder="Izaberi razlog" />
            </SelectTrigger>
            <SelectContent>
              {REASONS.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Textarea
            placeholder="Dodatni detalji (opciono)"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={2000}
          />
          <Button onClick={handleSubmit} disabled={isPending || !reason}>
            {isPending ? "Slanje..." : "Pošalji prijavu"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );

  if (triggerVariant === "menu-item") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Više opcija">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              setOpen(true);
            }}
          >
            <Flag className="h-4 w-4 mr-2" /> Prijavi
          </DropdownMenuItem>
        </DropdownMenuContent>
        {dialog}
      </DropdownMenu>
    );
  }

  return dialog;
}
