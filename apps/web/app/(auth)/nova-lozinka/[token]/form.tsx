"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { resetPassword } from "@/actions/reset-password";
import { Eye, EyeOff, KeyRound } from "lucide-react";

interface Props {
  token: string;
  email: string;
}

export function ResetPasswordForm({ token, email }: Props) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Lozinke se ne poklapaju");
      return;
    }

    startTransition(async () => {
      const result = await resetPassword(token, password);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success("Lozinka je uspešno promenjena. Prijavi se.");
      router.push("/prijava");
    });
  }

  return (
    <Card className="border-primary/20 shadow-xl shadow-primary/5">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <KeyRound className="h-7 w-7 text-primary" />
        </div>
        <CardTitle className="text-2xl">Nova lozinka</CardTitle>
        <CardDescription>
          Postavi novu lozinku za nalog <span className="font-medium">{email}</span>.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">Nova lozinka</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isPending}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Min 8 karaktera, veliko slovo i broj
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm">Potvrdi lozinku</Label>
            <Input
              id="confirm"
              type={showPassword ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              disabled={isPending}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isPending || !password || !confirm}>
            {isPending ? "Čuvanje..." : "Sačuvaj novu lozinku"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          <Link href="/prijava" className="text-primary underline underline-offset-4 hover:text-primary/80">
            Nazad na prijavu
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
