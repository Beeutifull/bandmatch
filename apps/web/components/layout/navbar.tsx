"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "./notification-bell";

export function Navbar() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-xl lg:hidden">
      <div className="flex h-14 items-center px-4">
        {/* Logo — visible on mobile, hidden on desktop (sidebar has logo) */}
        <Link href="/dashboard" className="flex items-center gap-2 lg:hidden">
          <svg viewBox="0 0 28 28" className="h-7 w-7" fill="none">
            <rect width="28" height="28" rx="7" fill="url(#topbar-logo)" />
            <path
              d="M9 20V13l5-3.5 5 3.5v7"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="15" r="2.5" stroke="white" strokeWidth="1.8" />
            <defs>
              <linearGradient id="topbar-logo" x1="0" y1="0" x2="28" y2="28">
                <stop stopColor="#9d44cc" />
                <stop offset="1" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
          </svg>
          <span className="text-lg font-bold">BandMatch</span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          {session ? (
            <>
              <NotificationBell side="bottom" />
              <Link href={`/profil/${session.user.id}`} className="hidden lg:block">
                <UserAvatar
                  name={session.user.name}
                  image={session.user.image}
                  className="h-8 w-8"
                />
              </Link>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/prijava">Prijava</Link>
              </Button>
              <Button asChild>
                <Link href="/registracija">Registracija</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
