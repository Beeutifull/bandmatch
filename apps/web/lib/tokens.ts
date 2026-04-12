import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";

export const TOKEN_TYPES = {
  VERIFY_EMAIL: "verify",
  RESET_PASSWORD: "reset",
} as const;

export type TokenType = (typeof TOKEN_TYPES)[keyof typeof TOKEN_TYPES];

const TOKEN_BYTE_LENGTH = 32;

function buildIdentifier(type: TokenType, email: string): string {
  return `${type}:${email.toLowerCase()}`;
}

function parseIdentifier(
  identifier: string,
): { type: string; email: string } | null {
  const colonIdx = identifier.indexOf(":");
  if (colonIdx < 0) return null;
  return {
    type: identifier.slice(0, colonIdx),
    email: identifier.slice(colonIdx + 1),
  };
}

export async function createToken(
  type: TokenType,
  email: string,
  expiresInMinutes: number,
): Promise<string> {
  const token = randomBytes(TOKEN_BYTE_LENGTH).toString("hex");
  const identifier = buildIdentifier(type, email);
  const expires = new Date(Date.now() + expiresInMinutes * 60 * 1000);

  await db.verificationToken.create({
    data: { identifier, token, expires },
  });

  return token;
}

export async function consumeToken(
  type: TokenType,
  token: string,
): Promise<string | null> {
  const record = await db.verificationToken.findUnique({
    where: { token },
  });

  if (!record) return null;

  const parsed = parseIdentifier(record.identifier);
  if (!parsed || parsed.type !== type) return null;

  if (record.expires < new Date()) {
    await db.verificationToken.deleteMany({ where: { token } });
    return null;
  }

  const deleted = await db.verificationToken.deleteMany({ where: { token } });
  if (deleted.count === 0) return null;

  return parsed.email;
}

export async function invalidateTokens(
  type: TokenType,
  email: string,
): Promise<void> {
  const identifier = buildIdentifier(type, email);
  await db.verificationToken.deleteMany({ where: { identifier } });
}

/**
 * Validira token bez brisanja. Koristi se za server-component provere
 * pre nego što se korisniku pokaže forma (npr. reset password landing).
 * Stvarni consume mora ići kroz `consumeToken` nakon submit-a forme.
 *
 * Vraća email ako je token validan (postoji, pravi tip, nije istekao), inače null.
 */
export async function peekToken(
  type: TokenType,
  token: string,
): Promise<string | null> {
  const record = await db.verificationToken.findUnique({
    where: { token },
  });

  if (!record) return null;

  const parsed = parseIdentifier(record.identifier);
  if (!parsed || parsed.type !== type) return null;

  if (record.expires < new Date()) return null;

  return parsed.email;
}
