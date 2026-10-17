"use client";

import { Eye, EyeOff, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { register } from "@/actions/auth";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { OAuthAvailability } from "@/lib/oauth";

export function RegisterForm({ oauth }: { oauth: OAuthAvailability }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);

    const result = await register(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    if (result?.success && result.email) {
      router.push(`/proveri-email?email=${encodeURIComponent(result.email)}`);
      return;
    }

    setError("Greška pri registraciji");
    setLoading(false);
  }

  return (
    <Card className="border-primary/20 shadow-xl shadow-primary/5">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Registracija</CardTitle>
        <CardDescription>Napravi nalog na BandMatch</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <OAuthButtons oauth={oauth} />

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
          )}

          <div className="space-y-2">
            <Label htmlFor="name">Ime i prezime</Label>
            <Input id="name" name="name" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Lozinka</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">Min 8 karaktera, veliko slovo i broj</p>
          </div>

          <Button type="submit" className="w-full font-semibold" disabled={loading}>
            {loading ? (
              "Registracija..."
            ) : (
              <>
                <UserPlus className="h-4 w-4 mr-2" /> Registruj se
              </>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Već imaš nalog?{" "}
          <Link
            href="/prijava"
            className="text-primary underline underline-offset-4 hover:text-primary/80"
          >
            Prijavi se
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
