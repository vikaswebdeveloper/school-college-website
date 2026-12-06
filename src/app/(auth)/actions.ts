"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { sendMailQuietly } from "@/lib/mail";
import { createRateLimiter } from "@/lib/security";
import { fakeVerify, hashPassword, verifyPassword } from "@/lib/auth/password";
import { emailSchema, loginSchema, passwordSchema } from "@/lib/auth/policy";
import { audit, clientIp, createSession, dashboardPath, destroySession } from "@/lib/auth/session";
import { consumeToken, issueToken } from "@/lib/auth/email-tokens";

export type FormState = { error?: string; ok?: string };

const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;

const loginIpLimit = createRateLimiter(20, 15 * 60 * 1000);
const mailLimit = createRateLimiter(5, 60 * 60 * 1000);

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};
const firstError = (e: z.ZodError) => e.issues[0]?.message ?? "Please check the form";
const tooMany: FormState = { error: "Too many attempts. Please try again later." };

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!loginIpLimit(ip).ok) return tooMany;

  const parsed = loginSchema.safeParse({ email: str(fd, "email"), password: str(fd, "password") });
  const fail: FormState = { error: "Invalid email or password, or the account is temporarily locked." };
  if (!parsed.success) return fail;
  const { email, password } = parsed.data;

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    await fakeVerify(password);
    await audit("login.fail", null, { reason: "unknown" });
    return fail;
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await audit("login.locked", user.id);
    return fail;
  }

  const good = await verifyPassword(user.passwordHash, password);
  if (!good) {
    const failed = user.failedLogins + 1;
    const lock = failed >= MAX_FAILED;
    await db.user.update({
      where: { id: user.id },
      data: { failedLogins: lock ? 0 : failed, lockedUntil: lock ? new Date(Date.now() + LOCK_MS) : null },
    });
    await audit(lock ? "login.lockout" : "login.fail", user.id);
    return fail;
  }
  if (user.status !== "ACTIVE") return fail;
  if (!user.emailVerifiedAt) return { error: "Please verify your email before logging in." };

  await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }); // opportunistic cleanup
  await createSession(user.id);
  await audit("login.ok", user.id);
  redirect(dashboardPath(user.role)); // fixed destination: no open-redirect via ?next=
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function forgotPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  const generic: FormState = { ok: "If an account exists for that email, a reset link has been sent." };
  if (!mailLimit(ip).ok) return tooMany;

  const parsed = emailSchema.safeParse(str(fd, "email"));
  if (!parsed.success) return generic;
  const user = await db.user.findUnique({ where: { email: parsed.data } });
  if (user && user.status === "ACTIVE") {
    const token = await issueToken(user.id, "RESET_PASSWORD");
    // A mail failure must look the same as success, or errors would reveal which emails have accounts.
    await sendMailQuietly({
      to: user.email,
      subject: "Reset your password",
      text: `Reset your password: ${env().APP_URL}/reset-password?token=${token}\nThis link expires in 30 minutes. If you did not ask for this, ignore this email.`,
    });
    await audit("password.reset.request", user.id);
  }
  return generic;
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!loginIpLimit(ip).ok) return tooMany;

  const pw = passwordSchema.safeParse(str(fd, "password"));
  if (!pw.success) return { error: firstError(pw.error) };
  if (pw.data !== str(fd, "confirm")) return { error: "Passwords do not match" };

  const userId = await consumeToken(str(fd, "token"), "RESET_PASSWORD");
  if (!userId) return { error: "This reset link is invalid or has expired." };

  await db.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(pw.data), failedLogins: 0, lockedUntil: null },
  });
  await db.session.deleteMany({ where: { userId } }); // log out everywhere
  await audit("password.reset.done", userId);
  redirect("/login?reset=1");
}

export async function verifyEmailAction(_: FormState, fd: FormData): Promise<FormState> {
  const userId = await consumeToken(str(fd, "token"), "VERIFY_EMAIL");
  if (!userId) return { error: "This verification link is invalid or has expired." };
  await db.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
  await audit("email.verified", userId);
  redirect("/login?verified=1");
}
