"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleSave } from "@/actions/saved";

interface SaveButtonProps {
  userId: string;
  initialSaved: boolean;
}

export function SaveButton({ userId, initialSaved }: SaveButtonProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      const result = await toggleSave(userId);
      setSaved(result.saved);
    });
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      disabled={isPending}
    >
      <Heart className={`h-5 w-5 ${saved ? "fill-red-500 text-red-500" : ""}`} />
    </Button>
  );
}
