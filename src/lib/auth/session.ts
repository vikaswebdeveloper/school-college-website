import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";
import { hashToken, newToken } from "./tokens";

const prod = process.env.NODE_ENV === "production";
// __Host- prefix: Secure, Path=/, no Domain, so it can't be overwritten from subdomains.
const COOKIE = prod ? "__Host-sid" : "sid";
const TTL_MS = 8 * 60 * 60 * 1000; // 8 hours absolute

export const dashboardPath = (role: Role) => `/dashboard/${role.toLowerCase()}`;

export async function clientIp() {
  const h = await headers();
  // Only trustworthy behind a proxy you control.
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export async function createSession(userId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + TTL_MS);
  const h = await headers();
  await db.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt,
      ip: await clientIp(),
      userAgent: h.get("user-agent")?.slice(0, 200) ?? null,
    },
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: prod,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export const getSession = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const s = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, name: true, email: true, role: true, status: true } } },
  });
  if (!s || s.expiresAt < new Date() || s.user.status !== "ACTIVE") return null;
  return { sessionId: s.id, user: s.user };
});

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(COOKIE);
}

/** Use in every protected page/layout/action. Never rely on the proxy alone. */
export async function requireRole(...roles: Role[]) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (!roles.includes(s.user.role)) redirect(dashboardPath(s.user.role));
  return s.user;
}

export async function audit(action: string, userId?: string | null, meta?: Record<string, string | number | boolean>) {
  await db.auditLog.create({ data: { action, userId: userId ?? null, ip: await clientIp(), meta } });
}
