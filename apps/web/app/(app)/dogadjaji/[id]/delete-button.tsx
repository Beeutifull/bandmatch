"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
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
    <button
      onClick={handleDelete}
      disabled={isPending}
      className="inline-flex items-center justify-center rounded-xl bg-destructive/10 text-destructive px-4 py-2 text-sm font-medium transition-colors hover:bg-destructive/20 disabled:opacity-50 disabled:pointer-events-none"
    >
      {isPending ? "Brisanje..." : "Obriši"}
    </button>
  );
}
