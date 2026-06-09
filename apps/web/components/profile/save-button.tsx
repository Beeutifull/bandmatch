"use client";

import { Heart } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { toggleSave } from "@/actions/saved";
import { Button } from "@/components/ui/button";

interface SaveButtonProps {
  userId: string;
  initialSaved: boolean;
}

export function SaveButton({ userId, initialSaved }: SaveButtonProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    // Optimistički update + rollback na grešci, da klik ne padne tiho.
    const previous = saved;
    setSaved(!previous);
    startTransition(async () => {
      try {
        const result = await toggleSave(userId);
        setSaved(result.saved);
      } catch (_err) {
        setSaved(previous);
        toast.error("Greška pri čuvanju profila. Pokušaj ponovo.");
      }
    });
  }

  return (
    <Button variant="ghost" size="icon" onClick={handleToggle} disabled={isPending}>
      <Heart className={`h-5 w-5 ${saved ? "fill-red-500 text-red-500" : ""}`} />
    </Button>
  );
}
