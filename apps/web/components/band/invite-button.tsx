"use client";

import { UserPlus } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { getAdminBands, sendBandInvite } from "@/actions/band-invite";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface InviteButtonProps {
  userId: string;
}

export function InviteButton({ userId }: InviteButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [bands, setBands] = useState<{ id: string; name: string }[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getAdminBands().then((result) => {
      setBands(result);
      setLoaded(true);
    });
  }, []);

  if (!loaded || bands.length === 0) return null;

  function handleInvite(bandId: string) {
    startTransition(async () => {
      const result = await sendBandInvite(bandId, userId);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Pozivnica je poslata!");
      }
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={isPending}>
          <UserPlus className="h-4 w-4 mr-1.5" />
          {isPending ? "Slanje..." : "Pozovi u bend"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {bands.map((band) => (
          <DropdownMenuItem
            key={band.id}
            disabled={isPending}
            onSelect={(e) => {
              e.preventDefault();
              handleInvite(band.id);
            }}
          >
            {band.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
