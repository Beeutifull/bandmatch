import { SearchX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="rounded-full bg-muted p-5">
        <SearchX className="h-9 w-9 text-muted-foreground" />
      </div>
      <h1 className="text-2xl font-bold">Stranica ne postoji</h1>
      <p className="max-w-sm text-muted-foreground">
        Link je možda zastareo, ili nemaš pristup ovoj stranici.
      </p>
      <div className="flex gap-2">
        <Button asChild>
          <Link href="/dashboard">Na početnu</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/pretraga">Pretraga</Link>
        </Button>
      </div>
    </div>
  );
}
