"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { changePassword } from "@/actions/settings";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (next !== confirm) {
      setError("Nove lozinke se ne poklapaju");
      return;
    }

    startTransition(async () => {
      const result = await changePassword(current, next);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      if (result.signedOut) {
        window.location.href = "/prijava?razlog=password-changed";
        return;
      }
      toast.success("Lozinka je uspešno promenjena");
      setCurrent("");
      setNext("");
      setConfirm("");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Promena lozinke</CardTitle>
        <CardDescription>Postavi novu lozinku za nalog.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
          )}
          <div className="space-y-2">
            <Label htmlFor="current">Trenutna lozinka</Label>
            <div className="relative">
              <Input
                id="current"
                type={show ? "text" : "password"}
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                required
                disabled={isPending}
              />
              <button
                type="button"
                aria-label={show ? "Sakrij lozinku" : "Prikaži lozinku"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="next">Nova lozinka</Label>
            <Input
              id="next"
              type={show ? "text" : "password"}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
              disabled={isPending}
            />
            <p className="text-xs text-muted-foreground">Min 8 karaktera, veliko slovo i broj</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Potvrdi novu lozinku</Label>
            <Input
              id="confirm"
              type={show ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              disabled={isPending}
            />
          </div>
          <Button type="submit" disabled={isPending || !current || !next || !confirm}>
            {isPending ? "Čuvanje..." : "Sačuvaj novu lozinku"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
