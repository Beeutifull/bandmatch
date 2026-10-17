import Link from "next/link";
import { BrandMark } from "@/components/shared/brand-mark";
import { Button } from "@/components/ui/button";

/**
 * Gornja traka za javne stranice na većim ekranima (prijava, registracija,
 * stranica škole). Na telefonu istu ulogu ima globalni Navbar.
 */
export function PublicHeader({ showAuthButtons = true }: { showAuthButtons?: boolean }) {
  return (
    <header className="sticky top-0 z-50 hidden border-b border-border bg-card/80 backdrop-blur-xl lg:block">
      <div className="mx-auto flex h-16 max-w-5xl items-center px-6">
        <Link href="/" className="flex items-center gap-2">
          <BrandMark id="public-header-logo" />
          <span className="text-lg font-bold">BandMatch</span>
        </Link>
        {showAuthButtons && (
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/prijava">Prijava</Link>
            </Button>
            <Button asChild>
              <Link href="/registracija">Registracija</Link>
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
