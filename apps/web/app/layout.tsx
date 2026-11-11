import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Navbar } from "@/components/layout/navbar";
import { Providers } from "@/components/providers";
import { TransitionNudge } from "@/components/shared/transition-nudge";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "BandMatch — Pronađi muzičare, napravi bend",
  description:
    "Platforma za povezivanje muzičara u Srbiji. Pronađi bend, vokalistu, instrumentalistu ili jam session u tvom gradu.",
  keywords: ["muzičari", "bend", "Srbija", "vokalist", "gitarista", "bubnjar"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sr-Latn" suppressHydrationWarning>
      {/* suppressHydrationWarning: browser extensions (npr. ColorZilla -> cz-shortcut-listen)
          ubacuju atribute na <body> pre hidracije; to nije app mismatch. */}
      <body className={inter.className} suppressHydrationWarning>
        <Providers>
          <TransitionNudge />
          <Navbar />
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
