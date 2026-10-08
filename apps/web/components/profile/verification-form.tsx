"use client";

import { KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { verifyStudentCode } from "@/actions/school";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface VerificationFormProps {
  schoolSlug: string;
}

export function VerificationForm({ schoolSlug }: VerificationFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    if (!code.trim()) {
      toast.error("Unesi verifikacioni kod");
      return;
    }

    startTransition(async () => {
      try {
        const result = await verifyStudentCode(code.trim(), schoolSlug);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success(`Uspešno si verifikovan — ${result.schoolName}`);
        setOpen(false);
        setCode("");
        router.refresh();
      } catch {
        toast.error("Greška pri verifikaciji. Pokušaj ponovo.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <KeyRound className="h-4 w-4 mr-1.5" />
          Unesi kod
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Verifikacija studenta</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code">Verifikacioni kod</Label>
            <Input
              id="code"
              placeholder="XXXX-XXXX"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={12}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <Button onClick={handleSubmit} disabled={isPending || !code.trim()} className="w-full">
            {isPending ? "Verifikacija..." : "Verifikuj"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
