import type { Prisma } from "@prisma/client";

/**
 * Javna polja korisnika za prikaz uz bend, pozivnicu, člana i slično.
 *
 * Nikad ne koristi `user: true` u upitima čiji rezultat ide na stranicu:
 * to vuče ceo red (passwordHash, email, tokenVersion, isAdmin...), a sve što
 * se prosledi client komponenti završi u HTML/RSC payload-u koji korisnik vidi.
 */
export const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  image: true,
} satisfies Prisma.UserSelect;
