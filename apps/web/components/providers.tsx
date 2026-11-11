"use client";

import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <SessionProvider>
        {children}
        {/* Gore, da poruka ne prekrije dugmad za čuvanje na dnu forme. */}
        <Toaster position="top-center" />
      </SessionProvider>
    </ThemeProvider>
  );
}
