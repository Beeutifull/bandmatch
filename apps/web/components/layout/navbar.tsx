"use client";

import {
  Bookmark,
  Calendar,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Pencil,
  Search,
  Settings,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MobileNav } from "./mobile-nav";
import { NotificationBell } from "./notification-bell";

const navLinks = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pretraga", label: "Pretraga", icon: Search },
  { href: "/poruke", label: "Poruke", icon: MessageCircle },
  { href: "/dogadjaji", label: "Događaji", icon: Calendar },
];

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();

  return (
    <header className="sticky top-3 z-50 mx-auto max-w-6xl px-4">
      <div className="flex h-14 items-center px-5 bg-card/80 backdrop-blur-xl border border-border/50 rounded-2xl shadow-lg shadow-background/50">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <svg viewBox="0 0 28 28" className="h-7 w-7" fill="none">
            <rect width="28" height="28" rx="7" fill="url(#logo-grad)" />
            <path
              d="M9 20V13l5-3.5 5 3.5v7"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="15" r="2.5" stroke="white" strokeWidth="1.8" />
            <defs>
              <linearGradient id="logo-grad" x1="0" y1="0" x2="28" y2="28">
                <stop stopColor="#9d44cc" />
                <stop offset="1" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
          </svg>
          <span className="text-xl font-bold">BandMatch</span>
        </Link>

        {session ? (
          <>
            <nav className="hidden md:flex items-center gap-6 text-sm">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 ${
                    pathname === link.href
                      ? "text-primary font-semibold transition-colors"
                      : "text-muted-foreground transition-colors hover:text-foreground/80"
                  }`}
                >
                  <link.icon className="h-4 w-4" />
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0">
                    <UserAvatar
                      name={session.user.name}
                      image={session.user.image}
                      className="h-8 w-8"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="px-3 py-2 border-b border-border mb-1">
                    <p className="text-sm font-medium truncate">{session.user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{session.user.email}</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link href={`/profil/${session.user.id}`} className="flex items-center gap-2">
                      <User className="h-4 w-4" /> Moj profil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/profil/izmeni" className="flex items-center gap-2">
                      <Pencil className="h-4 w-4" /> Izmeni profil
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/bend" className="flex items-center gap-2">
                      <Users className="h-4 w-4" /> Moji bendovi
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/sacuvano" className="flex items-center gap-2">
                      <Bookmark className="h-4 w-4" /> Sačuvano
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/podesavanja" className="flex items-center gap-2">
                      <Settings className="h-4 w-4" /> Podešavanja
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="flex items-center gap-2 text-destructive focus:text-destructive"
                  >
                    <LogOut className="h-4 w-4" /> Odjavi se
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
