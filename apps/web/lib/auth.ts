import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Facebook from "next-auth/providers/facebook";
import Google from "next-auth/providers/google";
import { configuredOAuth } from "@/lib/oauth";
import { cache } from "react";
import { db } from "./db";
import { rateLimit } from "./rate-limit";

class EmailNotVerifiedError extends CredentialsSignin {
  code = "EmailNotVerified";
}

class AccountBannedError extends CredentialsSignin {
  code = "AccountBanned";
}

class TooManyAttemptsError extends CredentialsSignin {
  code = "TooManyAttempts";
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LIMIT_PER_EMAIL = 10;
const LOGIN_LIMIT_PER_IP = 30;

/**
 * IP klijenta za rate limit. Prvi unos u X-Forwarded-For upisuje sam klijent
 * (lažljiv), a reverse proxy (Traefik u Coolify-u) DODAJE stvarnu adresu na
 * kraj. Zato uzimamo poslednji unos. Ako se ispred doda još jedan proxy
 * (npr. Cloudflare), ovo treba prebaciti na njegov header (CF-Connecting-IP).
 */
function clientIp(request: Request | undefined): string {
  const fwd = request?.headers.get("x-forwarded-for");
  const hops =
    fwd
      ?.split(",")
      .map((h) => h.trim())
      .filter(Boolean) ?? [];
  return hops.at(-1) || request?.headers.get("x-real-ip") || "unknown";
}

const nextAuth = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/prijava",
    newUser: "/registracija",
  },
  providers: [
    // Samo podešeni provajderi: bez ključeva Google/Facebook prijava vodi na grešku.
    ...(configuredOAuth().google ? [Google] : []),
    ...(configuredOAuth().facebook ? [Facebook] : []),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Lozinka", type: "password" },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = (credentials.email as string).toLowerCase();

        // Brute-force zaštita pre bcrypt-a (bcrypt je i CPU trošak).
        // Limit po emailu štiti jedan nalog, limit po IP-u sprečava probanje
        // mnogo naloga sa iste adrese. In-memory: važi za jednu instancu servera.
        const byEmail = rateLimit(`login:email:${email}`, LOGIN_LIMIT_PER_EMAIL, LOGIN_WINDOW_MS);
        const byIp = rateLimit(
          `login:ip:${clientIp(request)}`,
          LOGIN_LIMIT_PER_IP,
          LOGIN_WINDOW_MS,
        );
        if (!byEmail.success || !byIp.success) {
          throw new TooManyAttemptsError();
        }

        const user = await db.user.findUnique({
          where: { email },
        });

        if (!user?.passwordHash) return null;

        const isValid = await bcrypt.compare(credentials.password as string, user.passwordHash);

        if (!isValid) return null;

        if (!user.emailVerified) {
          throw new EmailNotVerifiedError();
        }

        if (user.bannedAt) {
          throw new AccountBannedError();
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      const userEmail = user.email?.toLowerCase();
      if (!userEmail) return true;

      const adminEmails = (process.env.ADMIN_EMAILS ?? "")
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);

      // Ban check za OAuth providere (Credentials je već provereno u authorize)
      if (account?.provider !== "credentials") {
        const dbUser = await db.user.findUnique({
          where: { email: userEmail },
          select: { bannedAt: true },
        });
        if (dbUser?.bannedAt) {
          return false;
        }
      }

      // Admin promo (idempotent)
      if (adminEmails.includes(userEmail)) {
        const dbUser = await db.user.findUnique({
          where: { email: userEmail },
          select: { id: true, isAdmin: true },
        });
        if (dbUser && !dbUser.isAdmin) {
          await db.user.update({
            where: { id: dbUser.id },
            data: { isAdmin: true },
          });
        }
      }

      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        const dbUser = await db.user.findUnique({
          where: { id: user.id! },
          select: {
            isAdmin: true,
            tokenVersion: true,
            staffSchoolId: true,
            musicianProfile: { select: { onboardingCompletedAt: true } },
          },
        });
        token.isAdmin = dbUser?.isAdmin ?? false;
        token.staffSchoolId = dbUser?.staffSchoolId ?? null;
        token.onboarded = Boolean(dbUser?.musicianProfile?.onboardingCompletedAt);
        token.tokenVersion = dbUser?.tokenVersion ?? 0;
        return token;
      }

      // Subsequent reads — invalidiraj token ako je tokenVersion bumpovan
      // (ban/unban) ili ako je user banovan (catch-all u slučaju race-a).
      if (token.id) {
        const dbUser = await db.user.findUnique({
          where: { id: token.id as string },
          // Onboarding status ide u isti upit: middleware ga čita iz tokena umesto
          // da za svaki zahtev pravi poseban upit u bazu.
          select: {
            tokenVersion: true,
            bannedAt: true,
            isAdmin: true,
            staffSchoolId: true,
            musicianProfile: { select: { onboardingCompletedAt: true } },
          },
        });
        if (!dbUser || dbUser.bannedAt || dbUser.tokenVersion !== token.tokenVersion) {
          return null;
        }
        // Drži isAdmin sinhronizovan na svakom refresh-u (jeftin select)
        token.isAdmin = dbUser.isAdmin;
        // Uloga osoblja škole se menja bez novog logovanja (super admin je dodeli/ukine).
        token.staffSchoolId = dbUser.staffSchoolId;
        token.onboarded = Boolean(dbUser.musicianProfile?.onboardingCompletedAt);
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.isAdmin = (token.isAdmin as boolean) ?? false;
        session.user.staffSchoolId = (token.staffSchoolId as string | null) ?? null;
        session.user.onboarded = (token.onboarded as boolean) ?? false;
      }
      return session;
    },
  },
});

export const { handlers, signOut } = nextAuth;

/** Middleware wrapper — koristi se samo u middleware.ts. */
export const authMiddleware = nextAuth.auth;

/**
 * Sesija za server komponente i server akcije.
 *
 * Umotana u React `cache()` da se u okviru jednog zahteva čita samo jednom.
 * Svako čitanje okida `jwt` callback, a on radi DB upit (tokenVersion/ban
 * provera). Bez keša layout, stranica i svaka pozvana akcija plaćaju taj upit
 * posebno.
 */
export const auth = cache(() => nextAuth.auth());
