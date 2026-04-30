import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PageProps {
  searchParams: Promise<{ reason?: string }>;
}

export default async function BanovanPage({ searchParams }: PageProps) {
  const { reason } = await searchParams;
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle>Nalog je banovan</CardTitle>
          <CardDescription>Tvoj BandMatch nalog je suspendovan od strane administracije.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {reason ? (
            <div>
              <p className="text-sm text-muted-foreground">Razlog:</p>
              <p className="text-sm">{reason}</p>
            </div>
          ) : null}
          <p className="text-sm text-muted-foreground">
            Ako misliš da je greška, javi nam na{" "}
            <a className="underline" href="mailto:support@bandmatch.app">support@bandmatch.app</a>.
          </p>
          <Link href="/" className="text-sm underline">Nazad na početnu</Link>
        </CardContent>
      </Card>
    </main>
  );
}
