"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MobileNav } from "./mobile-nav";
import { NotificationBell } from "./notification-bell";

export function Navbar() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <span className="text-xl font-bold">BandMatch</span>
        </Link>

        {session ? (
          <>
            <nav className="hidden md:flex items-center gap-6 text-sm">
              <Link href="/dashboard" className="transition-colors hover:text-foreground/80">
                Dashboard
              </Link>
              <Link href="/pretraga" className="transition-colors hover:text-foreground/80">
                Pretraga
              </Link>
              <Link href="/poruke" className="transition-colors hover:text-foreground/80">
                Poruke
              </Link>
              <Link href="/dogadjaji" className="transition-colors hover:text-foreground/80">
                Događaji
              </Link>
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={session.user.image ?? ""} alt={session.user.name ?? ""} />
                      <AvatarFallback>
                        {session.user.name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href="/profil/izmeni">Moj profil</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/sacuvano">Sačuvano</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/podesavanja">Podešavanja</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/" })}>
                    Odjavi se
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <MobileNav />
            </div>
          </>
        ) : (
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
