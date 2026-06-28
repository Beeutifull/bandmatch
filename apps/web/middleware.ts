import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const publicRoutes = ["/", "/prijava", "/registracija", "/o-platformi", "/za-skole", "/banovan"];

const publicRoutePrefixes = [
  "/verifikuj-email/",
  "/proveri-email",
  "/zaboravljena-lozinka",
  "/nova-lozinka/",
  "/potvrdi-novi-email/",
];

export default auth(async (req) => {
  const { pathname } = req.nextUrl;

  if (publicRoutes.some((route) => pathname === route)) {
    return NextResponse.next();
  }

  if (publicRoutePrefixes.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/skola/")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon") || pathname.includes(".")) {
    return NextResponse.next();
  }

  if (!req.auth) {
    const url = req.nextUrl.clone();
    url.pathname = "/prijava";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  // Enforce onboarding — ako ulogovan user nije završio onboarding, gurni ga na /onboarding.
  // Izuzeci: /onboarding ruta sama i /api/* (api može biti potreban za upload i sl).
  if (!pathname.startsWith("/onboarding") && !pathname.startsWith("/api/")) {
    const userId = req.auth.user?.id;
    if (userId) {
      const profile = await db.musicianProfile.findUnique({
        where: { userId },
        select: { onboardingCompletedAt: true },
      });
      if (!profile?.onboardingCompletedAt) {
        const url = req.nextUrl.clone();
        url.pathname = "/onboarding";
        url.search = "";
        return NextResponse.redirect(url);
      }
    }
  }

  // Admin route guard — vraća 404 (stealth) ako user nije admin
  if (pathname.startsWith("/admin")) {
    const userId = req.auth.user?.id;
    if (!userId) {
      return new NextResponse(null, { status: 404 });
    }
    const adminCheck = await db.user.findUnique({
      where: { id: userId },
      select: { isAdmin: true },
    });
    if (!adminCheck?.isAdmin) {
      return new NextResponse(null, { status: 404 });
    }
  }

  return NextResponse.next();
});

export const runtime = "nodejs";

export const config = {
  // Isključi /api/upload i /api/uploads iz matcher-a:
  // 1) middleware ne treba da ih protectuje (route handler ima svoj auth + rate limit),
  // 2) Next 15 ima default 10MB middlewareClientMaxBodySize koji bi blokirao velike video fajlove.
  // /api/health je javni liveness probe (Coolify health check) — mora da vrati 200 bez auth redirect-a.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/upload|api/uploads|api/health).*)"],
};
