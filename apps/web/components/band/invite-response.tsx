"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Check, X } from "lucide-react";
import { respondToInvite } from "@/actions/band-invite";

interface Instrument {
  id: string;
  name: string;
  icon?: string | null;
  category?: string | null;
}

interface InviteResponseProps {
  inviteId: string;
  bandName: string;
  instruments: Instrument[];
}

export function InviteResponse({
  inviteId,
  bandName,
  instruments,
}: InviteResponseProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showInstrumentDialog, setShowInstrumentDialog] = useState(false);
  const [selectedInstrumentId, setSelectedInstrumentId] = useState("");

  function handleAccept() {
    startTransition(async () => {
      const result = await respondToInvite(
        inviteId,
        true,
        selectedInstrumentId || undefined
      );
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(`Priduzili ste se bendu "${bandName}"!`);
        router.refresh();
      }
      setShowInstrumentDialog(false);
    });
  }

  function handleDecline() {
    startTransition(async () => {
      const result = await respondToInvite(inviteId, false);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Pozivnica je odbijena.");
        router.refresh();
      }
    });
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          className="bg-accent text-accent-foreground font-bold"
          onClick={() => setShowInstrumentDialog(true)}
          disabled={isPending}
        >
          <Check className="h-4 w-4 mr-1" />
          Prihvati
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={handleDecline}
          disabled={isPending}
        >
          <X className="h-4 w-4 mr-1" />
          Odbij
        </Button>
      </div>

      <Dialog
        open={showInstrumentDialog}
        onOpenChange={(open) => !open && setShowInstrumentDialog(false)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pridruzi se bendu &quot;{bandName}&quot;</DialogTitle>
            <DialogDescription>
              Izaberite instrument koji svirate u ovom bendu.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label>Instrument</Label>
            <Select
              value={selectedInstrumentId}
              onValueChange={setSelectedInstrumentId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Izaberite instrument" />
              </SelectTrigger>
              <SelectContent>
                {instruments.map((inst) => (
                  <SelectItem key={inst.id} value={inst.id}>
                    {inst.icon ? `${inst.icon} ` : ""}
                    {inst.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowInstrumentDialog(false)}
              disabled={isPending}
            >
              Odustani
            </Button>
            <Button
              className="bg-accent text-accent-foreground font-bold"
              onClick={handleAccept}
              disabled={isPending}
            >
              {isPending ? "Prihvatanje..." : "Prihvati pozivnicu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
