import { CheckCircle2, XCircle } from "lucide-react";
import Link from "next/link";
import { verifyEmailChange } from "@/actions/settings";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function PotvrdiNoviEmailPage({ params }: Props) {
  const { token } = await params;
  const result = await verifyEmailChange(token);

  if (result.status === "success") {
    return (
      <Card className="border-primary/20 shadow-xl shadow-primary/5">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <CheckCircle2 className="h-7 w-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">Email adresa potvrđena</CardTitle>
          <CardDescription>
            Tvoja nova email adresa je sada aktivna:{" "}
            <span className="font-medium">{result.newEmail}</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href="/podesavanja">Idi na podešavanja</Link>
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
          Link za potvrdu nove email adrese je istekao ili je već iskorišćen.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild className="w-full">
          <Link href="/podesavanja">Nazad na podešavanja</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
