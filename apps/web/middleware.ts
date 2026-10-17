import { NextResponse } from "next/server";
import { authMiddleware } from "@/lib/auth";

const publicRoutes = ["/", "/prijava", "/registracija", "/o-platformi", "/za-skole", "/banovan"];

const publicRoutePrefixes = [
  "/verifikuj-email/",
  "/proveri-email",
  "/zaboravljena-lozinka",
  "/nova-lozinka/",
  "/potvrdi-novi-email/",
];

export default authMiddleware(async (req) => {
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
  const isStaffOrAdmin = Boolean(req.auth.user?.isAdmin || req.auth.user?.staffSchoolId);
  // Osoblje škole i super admin ne moraju da imaju muzičarski profil da bi
  // koristili admin panel.
  const skipOnboarding = pathname.startsWith("/admin") && isStaffOrAdmin;
  if (!skipOnboarding && !pathname.startsWith("/onboarding") && !pathname.startsWith("/api/")) {
    // `onboarded` je svež: jwt callback ga čita iz baze u istom upitu kao ban
    // i tokenVersion, pa ovde nema dodatnog upita.
    if (req.auth.user?.id && !req.auth.user.onboarded) {
      const url = req.nextUrl.clone();
      // Osoblje škole i super admin bez muzičarskog profila posle prijave idu
      // u admin deo, a ne u onboarding za muzičare. Onboarding im ostaje
      // dostupan direktno, ako žele i profil muzičara.
      url.pathname = isStaffOrAdmin ? "/admin" : "/onboarding";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // Admin route guard — vraća 404 (stealth) ako user nije ni super admin ni osoblje škole.
  // `isAdmin` je već svež: jwt callback ga u ovom istom zahtevu čita iz baze,
  // pa poseban upit ovde bi bio duplikat.
  // Fina provera (super admin naspram osoblja koje škole) radi se na svakoj stranici.
  if (pathname.startsWith("/admin") && !isStaffOrAdmin) {
    // Rewrite na nepostojeću putanju: prikazuje se ista 404 stranica kao za
    // svaki drugi nepostojeći link, umesto prazne bele strane.
    return NextResponse.rewrite(new URL("/__nepostoji", req.url), { status: 404 });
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
