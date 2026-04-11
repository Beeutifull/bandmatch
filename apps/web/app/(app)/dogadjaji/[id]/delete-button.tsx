"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteEvent } from "@/actions/events";

export function DeleteEventButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (!confirm("Da li ste sigurni da želite da obrišete ovaj događaj?")) {
      return;
    }

    startTransition(async () => {
      const result = await deleteEvent(eventId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Događaj je obrisan.");
        router.push("/dogadjaji");
      }
    });
  }

  return (
    <Button
      variant="destructive"
      size="sm"
      onClick={handleDelete}
      disabled={isPending}
    >
      {isPending ? "Brisanje..." : "Obriši"}
    </Button>
  );
}
