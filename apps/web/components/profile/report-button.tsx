"use client";

import { useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createReport } from "@/actions/reports";
import { toast } from "sonner";

const REASONS = [
  { value: "SPAM", label: "Spam" },
  { value: "HARASSMENT", label: "Uznemiravanje" },
  { value: "FAKE_PROFILE", label: "Lažni profil" },
  { value: "INAPPROPRIATE_CONTENT", label: "Neprimereni sadržaj" },
  { value: "OTHER", label: "Drugo" },
] as const;

interface ReportButtonProps {
  reportedId: string;
}

export function ReportButton({ reportedId }: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    if (!reason) {
      toast.error("Izaberi razlog prijave");
      return;
    }

    startTransition(async () => {
      try {
        await createReport({
          reportedId,
          reason,
          details: details || undefined,
        });
        toast.success("Prijava je uspešno poslata");
        setOpen(false);
        setReason("");
        setDetails("");
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Greška pri slanju prijave"
        );
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Flag className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Prijavi korisnika</DialogTitle>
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
}
