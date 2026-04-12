import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { peekToken, TOKEN_TYPES } from "@/lib/tokens";
import { XCircle } from "lucide-react";
import { ResetPasswordForm } from "./form";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function NovaLozinkaPage({ params }: Props) {
  const { token } = await params;
  const email = await peekToken(TOKEN_TYPES.RESET_PASSWORD, token);

  if (!email) {
    return (
      <Card className="border-destructive/20 shadow-xl shadow-destructive/5">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
            <XCircle className="h-7 w-7 text-destructive" />
          </div>
          <CardTitle className="text-2xl">Link nije validan</CardTitle>
          <CardDescription>
            Link za resetovanje lozinke je istekao ili je već iskorišćen.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button asChild className="w-full">
            <Link href="/zaboravljena-lozinka">Zatraži novi link</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/prijava">Nazad na prijavu</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <ResetPasswordForm token={token} email={email} />;
}
