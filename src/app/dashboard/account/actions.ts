"use server";

import { db } from "@/lib/db";
import { audit, createSession, requireRole } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { passwordSchema } from "@/lib/auth/policy";
import { parseForm } from "@/lib/form";
import { createRateLimiter } from "@/lib/security";
import { changePasswordSchema } from "@/lib/users";

export type FormState = { error?: string; ok?: string };

const limiter = createRateLimiter(8, 15 * 60 * 1000); // 8 attempts / 15 min / user

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireRole("STUDENT", "FACULTY", "PARENT", "ADMIN");
  if (!limiter(me.id).ok) return { error: "Too many attempts. Please try again later." };
  const p = parseForm(changePasswordSchema, fd);
  if ("error" in p) return p;
  const strong = passwordSchema.safeParse(p.data.password);
  if (!strong.success) return { error: strong.error.issues[0]?.message ?? "Choose a stronger password" };

  const user = await db.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
  if (!user || !(await verifyPassword(user.passwordHash, p.data.current))) {
    await audit("password.change.fail", me.id);
    return { error: "Your current password is not correct." };
  }
  if (p.data.current === p.data.password) return { error: "Choose a password you have not used just now." };

  await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(p.data.password) } });
  await db.session.deleteMany({ where: { userId: me.id } }); // sign out everywhere else
  await createSession(me.id); // keep this browser signed in with a fresh session
  await audit("password.change", me.id);
  return { ok: "Password changed. Other devices were signed out." };
}
