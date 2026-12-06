import "server-only";
import { db } from "@/lib/db";
import { hashToken, newToken } from "@/lib/auth/tokens";

export type TokenType = "VERIFY_EMAIL" | "RESET_PASSWORD";

export const TOKEN_TTL: Record<TokenType, number> = {
  VERIFY_EMAIL: 24 * 60 * 60 * 1000,
  RESET_PASSWORD: 30 * 60 * 1000,
};
/** Longer window for an admin-issued "set your password" link. */
export const INVITE_TTL = 72 * 60 * 60 * 1000;

/** Create a single-use token. Only its hash is stored. Earlier unused tokens of the type are voided. */
export async function issueToken(userId: string, type: TokenType, ttlMs: number = TOKEN_TTL[type]) {
  const token = newToken();
  await db.emailToken.deleteMany({ where: { userId, type, usedAt: null } });
  await db.emailToken.create({ data: { userId, type, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + ttlMs) } });
  return token;
}

/** Single-use token lookup. Returns the userId or null. */
export async function consumeToken(token: string, type: TokenType) {
  if (!token || token.length > 100) return null;
  const t = await db.emailToken.updateMany({
    where: { tokenHash: hashToken(token), type, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  if (t.count !== 1) return null; // atomic: a token can only be used once
  const row = await db.emailToken.findUnique({ where: { tokenHash: hashToken(token) } });
  return row?.userId ?? null;
}
