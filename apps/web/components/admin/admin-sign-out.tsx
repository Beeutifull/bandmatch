"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

/**
 * Odjava iz admin panela. Osoblje škole bez muzičarskog profila ne može da
 * izađe preko „Nazad u aplikaciju" (middleware ga vraća u /admin), pa bez ovog
 * dugmeta ne bi imalo kako da se odjavi.
 */
export function AdminSignOut({ compact }: { compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/" })}
      className={
        compact
          ? "ml-auto flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-destructive hover:bg-destructive/10"
          : "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
      }
    >
      <LogOut className="h-4 w-4" />
      Odjavi se
    </button>
  );
}
