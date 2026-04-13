"use client";

import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { requestPasswordReset } from "@/actions/reset-password";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ZaboravljenaLozinkaPage() {
  const [email, setEmail] = useState("");
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email) return;

    startTransition(async () => {
      await requestPasswordReset(email);
      setSent(true);
      toast.success("Ako nalog postoji, link za resetovanje je poslat na tvoj email.");
    });
  }

  return (
    <Card className="border-primary/20 shadow-xl shadow-primary/5">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <KeyRound className="h-7 w-7 text-primary" />
        </div>
        <CardTitle className="text-2xl">Zaboravljena lozinka?</CardTitle>
        <CardDescription>
          Unesi email adresu i poslaćemo ti link za resetovanje lozinke.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isPending || sent}
            />
          </div>
          <Button type="submit" className="w-full" disabled={isPending || sent || !email}>
            {isPending ? "Slanje..." : sent ? "Link poslat" : "Pošalji link za reset"}
          </Button>
        </form>
        <p className="text-center text-sm text-muted-foreground">
          <Link
            href="/prijava"
            className="text-primary underline underline-offset-4 hover:text-primary/80"
          >
            Nazad na prijavu
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
