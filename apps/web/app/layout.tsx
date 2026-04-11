import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/layout/navbar";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "BandMatch — Pronađi muzičare, napravi bend",
  description:
    "Platforma za povezivanje muzičara u Srbiji. Pronađi bend, vokalistu, instrumentalistu ili jam session u tvom gradu.",
  keywords: ["muzičari", "bend", "Srbija", "vokalist", "gitarista", "bubnjar"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sr" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <Navbar />
          <main className="min-h-[calc(100vh-3.5rem)]">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
