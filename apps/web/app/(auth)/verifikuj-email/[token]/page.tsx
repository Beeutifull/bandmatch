import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { verifyEmailToken } from "@/actions/verify-email";
import { CheckCircle2, XCircle } from "lucide-react";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function VerifyEmailPage({ params }: Props) {
  const { token } = await params;
  const result = await verifyEmailToken(token);

  if (result.status === "success") {
    return (
      <Card className="border-primary/20 shadow-xl shadow-primary/5">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <CheckCircle2 className="h-7 w-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">Email potvrđen!</CardTitle>
          <CardDescription>
            Tvoj nalog je aktiviran. Sada se možeš prijaviti.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/prijava">Prijavi se</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-destructive/20 shadow-xl shadow-destructive/5">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
          <XCircle className="h-7 w-7 text-destructive" />
        </div>
        <CardTitle className="text-2xl">Link nije validan</CardTitle>
        <CardDescription>
          Link za potvrdu emaila je istekao ili je već iskorišćen.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button asChild className="w-full">
          <Link href="/proveri-email">Pošalji novi link</Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link href="/prijava">Nazad na prijavu</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
