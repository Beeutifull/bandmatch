"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Suspense, useState } from "react";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { demoLoginPrefill } from "@/lib/demo-login-link";
import type { OAuthAvailability } from "@/lib/oauth";

const RAZLOG_MESSAGES: Record<string, string> = {
  "password-changed": "Lozinka je promenjena. Prijavi se sa novom lozinkom.",
  "email-changed": "Email je promenjen. Prijavi se sa novom email adresom.",
};

function LoginPageInner({ oauth }: { oauth: OAuthAvailability }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const razlog = searchParams.get("razlog");
  const razlogMessage = razlog ? RAZLOG_MESSAGES[razlog] : null;
  // Povratak na stranicu sa koje je korisnik došao (npr. stranica škole).
  // Samo relativna putanja: "//evil.com" ili pun URL bi bio otvoren redirect.
  const requested = searchParams.get("callbackUrl");
  // Obrnuta kosa crta i beline se takođe odbijaju: pregledač "/\evil.com" i
  // "/<tab>/evil.com" tumači kao "//evil.com".
  const callbackUrl =
    requested && /^\/(?![/\\])[^\s\\]*$/.test(requested) ? requested : "/dashboard";
  // QR sa prezentacije: demo nalog stiže sa popunjenim emailom i lozinkom.
  const prefill = demoLoginPrefill(searchParams);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setUnverifiedEmail(null);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      // Auth.js v5: signIn rezultat uključuje `code` kad authorize baca CredentialsSignin subklas
      const code = (result as { code?: string }).code;
      if (code === "AccountBanned") {
        router.push("/banovan");
        return;
      } else if (code === "EmailNotVerified") {
        setUnverifiedEmail(email);
      } else if (code === "TooManyAttempts") {
        setError("Previše pokušaja prijave. Pokušaj ponovo za 15 minuta.");
      } else {
        setError("Pogrešan email ili lozinka");
      }
      setLoading(false);
    } else {
      // Puno učitavanje, ne router.push: dok je korisnik bio odjavljen, Next je
      // mogao unapred da učita zaštićenu stranicu (npr. logo ka /dashboard u
      // traci na telefonu) i da zapamti preusmerenje na /prijava. router.push bi
      // iskoristio to zapamćeno preusmerenje i vratio tek prijavljenog korisnika
      // na prijavu. Novo učitavanje briše sve što je zapamćeno pre prijave.
      window.location.assign(callbackUrl);
    }
  }

  return (
    <Card className="border-primary/20 shadow-xl shadow-primary/5">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Prijava</CardTitle>
        <CardDescription>Uloguj se na BandMatch</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <OAuthButtons oauth={oauth} callbackUrl={callbackUrl} />

        <form onSubmit={handleSubmit} className="space-y-4">
          {razlogMessage && !error && !unverifiedEmail && (
            <div className="rounded-md bg-amber-500/10 border border-amber-500/20 p-3 text-sm text-amber-900 dark:text-amber-200">
              {razlogMessage}
            </div>
          )}

          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
          )}

          {unverifiedEmail && (
            <div className="rounded-md bg-amber-500/10 border border-amber-500/20 p-3 text-sm">
              <p className="font-medium text-amber-900 dark:text-amber-200 mb-2">
                Email nije potvrđen
              </p>
              <p className="text-amber-800 dark:text-amber-300 mb-3">
                Moraš prvo potvrditi email pre prijave.
              </p>
              <Link
                href={`/proveri-email?email=${encodeURIComponent(unverifiedEmail)}`}
                className="inline-block rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
              >
                Idi na potvrdu emaila
              </Link>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required defaultValue={prefill.email} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Lozinka</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                defaultValue={prefill.password}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="text-right">
            <Link
              href="/zaboravljena-lozinka"
              className="text-sm text-muted-foreground hover:text-primary hover:underline underline-offset-4"
            >
              Zaboravljena lozinka?
            </Link>
          </div>

          <Button
            type="submit"
            className="w-full bg-primary hover:bg-primary/90"
            disabled={loading}
          >
            {loading ? "Prijava..." : "Prijavi se"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Nemaš nalog?{" "}
          <Link
            href="/registracija"
            className="text-primary underline underline-offset-4 hover:text-primary/80"
          >
            Registruj se
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export function LoginForm({ oauth }: { oauth: OAuthAvailability }) {
  return (
    <Suspense fallback={null}>
      <LoginPageInner oauth={oauth} />
    </Suspense>
  );
}
