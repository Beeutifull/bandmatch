"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { register } from "@/actions/auth";
import { Eye, EyeOff, UserPlus } from "lucide-react";

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
    <Card className="border-primary/20 shadow-xl shadow-primary/5">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Registracija</CardTitle>
        <CardDescription>Napravi nalog na BandMatch</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="hover:border-primary/40" onClick={() => signIn("google", { callbackUrl: "/dashboard" })}>
            Google
          </Button>
          <Button variant="outline" className="hover:border-primary/40" onClick={() => signIn("facebook", { callbackUrl: "/dashboard" })}>
            Facebook
          </Button>
        </div>

        <div className="relative flex items-center gap-3">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-primary/20" />
          <span className="text-xs text-muted-foreground">ili</span>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent via-border to-primary/20" />
        </div>

        <form action={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label>Ja sam</Label>
            <div className="flex rounded-full border border-primary/20 p-1">
              <button
                type="button"
                className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                  userType === "MUSICIAN"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => setUserType("MUSICIAN")}
              >
                Muzičar
              </button>
              <button
                type="button"
                className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                  userType === "BAND"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => setUserType("BAND")}
              >
                Bend
              </button>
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
            <div className="relative">
              <Input id="password" name="password" type={showPassword ? "text" : "password"} required />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Min 8 karaktera, veliko slovo i broj
            </p>
          </div>

          <Button type="submit" className="w-full bg-accent text-accent-foreground font-bold hover:bg-accent/90" disabled={loading}>
            {loading ? "Registracija..." : <><UserPlus className="h-4 w-4 mr-2" /> Registruj se</>}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Već imaš nalog?{" "}
          <Link href="/prijava" className="text-primary underline underline-offset-4 hover:text-primary/80">
            Prijavi se
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
