import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Facebook from "next-auth/providers/facebook";
import Google from "next-auth/providers/google";
import { db } from "./db";

class EmailNotVerifiedError extends CredentialsSignin {
  code = "EmailNotVerified";
}

class AccountBannedError extends CredentialsSignin {
  code = "AccountBanned";
}

export const { handlers, auth, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/prijava",
    newUser: "/registracija",
  },
  providers: [
    Google,
    Facebook,
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Lozinka", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await db.user.findUnique({
          where: { email: (credentials.email as string).toLowerCase() },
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
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id!;
        // Pri prvom sign-in-u, dohvati isAdmin iz baze
        const dbUser = await db.user.findUnique({
          where: { id: user.id! },
          select: { isAdmin: true },
        });
        token.isAdmin = dbUser?.isAdmin ?? false;
      }
      // Manualno refreshovanje via update()
      if (trigger === "update") {
        const dbUser = await db.user.findUnique({
          where: { id: token.id as string },
          select: { isAdmin: true },
        });
        token.isAdmin = dbUser?.isAdmin ?? false;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.isAdmin = (token.isAdmin as boolean) ?? false;
      }
      return session;
    },
  },
});
