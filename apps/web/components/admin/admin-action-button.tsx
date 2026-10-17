"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface AdminActionButtonProps {
  label: string;
  variant?: "default" | "destructive" | "outline";
  confirmTitle: string;
  confirmDescription: string;
  requireReason?: boolean;
  onConfirm: (reason: string) => Promise<void>;
}

export function AdminActionButton({
  label,
  variant = "default",
  confirmTitle,
  confirmDescription,
  requireReason = true,
  onConfirm,
}: AdminActionButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    if (requireReason && reason.trim().length < 5) {
      toast.error("Razlog mora imati najmanje 5 karaktera");
      return;
    }
    startTransition(async () => {
      try {
        await onConfirm(reason);
        toast.success("Akcija izvršena");
        setOpen(false);
        setReason("");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Greška");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant={variant} size="sm">
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirmTitle}</AlertDialogTitle>
          <AlertDialogDescription>{confirmDescription}</AlertDialogDescription>
        </AlertDialogHeader>
        {requireReason ? (
          <Textarea
            placeholder="Razlog (obavezno, najmanje 5 karaktera)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="min-h-[80px]"
          />
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setReason("")}>Odustani</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={pending}>
            {pending ? "Slanje..." : "Potvrdi"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
