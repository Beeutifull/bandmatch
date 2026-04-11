"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Trash2 } from "lucide-react";
import { deleteBand } from "@/actions/band";

interface DeleteBandButtonProps {
  bandId: string;
  bandName: string;
}

export function DeleteBandButton({ bandId, bandName }: DeleteBandButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteBand(bandId);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Bend je obrisan.");
        router.push("/bend");
      }
      setOpen(false);
    });
  }

  return (
    <>
      <Button
        variant="destructive"
        onClick={() => setOpen(true)}
        className="rounded-xl"
      >
        <Trash2 className="h-4 w-4 mr-1.5" />
        Obrisi bend
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Obrisi bend</DialogTitle>
            <DialogDescription>
              Da li ste sigurni da zelite da obrisete bend{" "}
              <span className="font-medium text-foreground">
                &quot;{bandName}&quot;
              </span>
              ? Ova akcija je trajna i ne moze se ponistiti.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Odustani
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isPending}
            >
              {isPending ? "Brisanje..." : "Obrisi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
