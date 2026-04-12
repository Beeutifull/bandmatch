"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requestEmailChange } from "@/actions/settings";

interface Props {
  currentEmail: string;
  pendingEmail: string | null;
}

export function EmailSection({ currentEmail, pendingEmail }: Props) {
  const [newEmail, setNewEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await requestEmailChange(newEmail);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success("Link za potvrdu nove adrese je poslat. Proveri inbox.");
      setNewEmail("");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Email adresa</CardTitle>
        <CardDescription>
          Trenutna adresa: <span className="font-medium">{currentEmail}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {pendingEmail && (
          <div className="rounded-md bg-amber-500/10 border border-amber-500/20 p-3 text-sm">
            <p className="font-medium text-amber-900 dark:text-amber-200 mb-1">
              Pending promena
            </p>
            <p className="text-amber-800 dark:text-amber-300">
              Zahtev za promenu na <span className="font-medium">{pendingEmail}</span>{" "}
              je poslat. Proveri inbox na toj adresi i klikni link za potvrdu.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="newEmail">Nova email adresa</Label>
            <Input
              id="newEmail"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
              disabled={isPending}
            />
            <p className="text-xs text-muted-foreground">
              Poslaćemo link za potvrdu na novu adresu. Stara ostaje aktivna dok ne potvrdiš.
            </p>
          </div>
          <Button type="submit" disabled={isPending || !newEmail}>
            {isPending ? "Slanje..." : "Promeni email"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
