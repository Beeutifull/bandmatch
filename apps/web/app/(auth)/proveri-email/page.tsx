"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, useTransition } from "react";
import { toast } from "sonner";
import { resendVerificationEmail } from "@/actions/verify-email";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function ProveriEmailContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);

  function handleResend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email) return;

    startTransition(async () => {
      await resendVerificationEmail(email);
      setSent(true);
      toast.success("Ako nalog postoji i nije potvrđen, link je ponovo poslat na tvoj email.");
    });
  }

  return (
    <Card className="border-primary/20 shadow-xl shadow-primary/5">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Mail className="h-7 w-7 text-primary" />
        </div>
        <CardTitle className="text-2xl">Proveri svoj email</CardTitle>
        <CardDescription>
          {initialEmail
            ? `Poslali smo link za potvrdu na ${initialEmail}. Klikni na link u poruci da aktiviraš nalog.`
            : "Poslali smo ti link za potvrdu emaila. Klikni na link u poruci da aktiviraš nalog."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleResend} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Nije stigao? Unesi email i pošalji ponovo:</Label>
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
            {isPending ? "Slanje..." : sent ? "Link poslat" : "Pošalji ponovo"}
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

export default function ProveriEmailPage() {
  return (
    <Suspense fallback={null}>
      <ProveriEmailContent />
    </Suspense>
  );
}
