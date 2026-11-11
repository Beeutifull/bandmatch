"use client";

import {
  Bookmark,
  Guitar,
  LogOut,
  Menu,
  Settings,
  Shield,
  User,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function MoreSheet() {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();

  const isAdmin = Boolean(session?.user?.isAdmin);

  const moreItems = [
    { href: "__profile__", label: "Moj profil", icon: User },
    { href: "/bend", label: "Moji bendovi", icon: Guitar },
    { href: "/sacuvano", label: "Sačuvano", icon: Bookmark },
    { href: "/podesavanja", label: "Podešavanja", icon: Settings },
    ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: Shield }] : []),
  ];

  function resolveHref(href: string) {
    // Vidi sidebar.tsx: bez sesije privremeno na dashboard, nikad sirovi "__profile__".
    if (href === "__profile__") return session?.user?.id ? `/profil/${session.user.id}` : "/dashboard";
    return href;
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="flex flex-col items-center justify-center gap-0.5 text-muted-foreground cursor-pointer">
          <Menu className="h-5 w-5" />
          <span className="text-[10px]">Više</span>
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl pb-[env(safe-area-inset-bottom)]">
        <SheetTitle className="sr-only">Više opcija</SheetTitle>
        <nav className="space-y-1 py-2">
          {moreItems.map((item) => (
            <Link
              key={item.href}
              href={resolveHref(item.href)}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-md text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-border pt-3 pb-1 flex items-center justify-between px-3">
          <ThemeToggle />
          <button
            onClick={() => {
              setOpen(false);
              signOut({ callbackUrl: "/" });
            }}
            className="flex items-center gap-2 text-sm text-destructive font-medium cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Odjavi se
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
