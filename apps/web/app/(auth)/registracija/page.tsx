"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { register } from "@/actions/auth";

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [userType, setUserType] = useState<"MUSICIAN" | "BAND">("MUSICIAN");

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    formData.set("type", userType);
    const result = await register(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Registracija</CardTitle>
        <CardDescription>Napravi nalog na BandMatch</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => signIn("google", { callbackUrl: "/dashboard" })}>
            Google
          </Button>
          <Button variant="outline" onClick={() => signIn("facebook", { callbackUrl: "/dashboard" })}>
            Facebook
          </Button>
        </div>

        <div className="relative">
          <Separator />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2 text-xs text-muted-foreground">
            ili
          </span>
        </div>

        <form action={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label>Ja sam</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={userType === "MUSICIAN" ? "default" : "outline"}
                onClick={() => setUserType("MUSICIAN")}
              >
                Muzičar
              </Button>
              <Button
                type="button"
                variant={userType === "BAND" ? "default" : "outline"}
                onClick={() => setUserType("BAND")}
              >
                Bend
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">
              {userType === "MUSICIAN" ? "Ime i prezime" : "Ime benda"}
            </Label>
            <Input id="name" name="name" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Lozinka</Label>
            <Input id="password" name="password" type="password" required />
            <p className="text-xs text-muted-foreground">
              Min 8 karaktera, veliko slovo i broj
            </p>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Registracija..." : "Registruj se"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Već imaš nalog?{" "}
          <Link href="/prijava" className="underline underline-offset-4 hover:text-primary">
            Prijavi se
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
