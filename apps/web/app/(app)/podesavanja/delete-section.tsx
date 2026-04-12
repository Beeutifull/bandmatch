"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { deleteAccount } from "@/actions/settings";
import { Trash2 } from "lucide-react";

export function DeleteSection() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  function handleConfirm() {
    setError(null);
    if (!password) {
      setError("Unesi lozinku za potvrdu");
      return;
    }
    startTransition(async () => {
      const result = await deleteAccount(password);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success("Nalog je obrisan");
      setOpen(false);
      router.push("/");
      router.refresh();
    });
  }

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle className="text-destructive">Obriši nalog</CardTitle>
        <CardDescription>
          Trajno brisanje naloga i svih povezanih podataka. Ova akcija je nepovratna.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) {
              setPassword("");
              setError(null);
            }
          }}
        >
          <AlertDialogTrigger asChild>
            <Button variant="destructive">
              <Trash2 className="h-4 w-4 mr-2" />
              Obriši nalog
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Trajno brisanje naloga</AlertDialogTitle>
              <AlertDialogDescription>
                Ovo će obrisati tvoj profil, sve poruke, bendove koje si kreirao/la,
                događaje, recenzije, i sve povezane podatke. Akcija je nepovratna.
                Za potvrdu unesi lozinku.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-2">
              {error && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              <Label htmlFor="delete-password">Lozinka</Label>
              <Input
                id="delete-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isPending}
                autoFocus
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>Otkaži</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-destructive/90"
                onClick={(e) => {
                  e.preventDefault();  // don't close dialog until async completes
                  handleConfirm();
                }}
                disabled={isPending}
              >
                {isPending ? "Brisanje..." : "Potvrdi brisanje"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
