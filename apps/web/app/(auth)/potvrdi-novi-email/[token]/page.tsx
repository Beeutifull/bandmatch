import { XCircle } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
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
    // Sesija je invalidirana — korisnik mora ponovo da se prijavi sa novom email adresom.
    redirect("/prijava?razlog=email-changed");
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
