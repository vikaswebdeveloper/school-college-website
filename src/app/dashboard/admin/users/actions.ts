"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { sendMailQuietly } from "@/lib/mail";
import { audit, requireRole } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { INVITE_TTL, issueToken } from "@/lib/auth/email-tokens";
import { parseForm } from "@/lib/form";
import { createRateLimiter } from "@/lib/security";
import { createUserSchema, idOnly, updateUserSchema } from "@/lib/users";

export type FormState = { error?: string; ok?: string };

const limiter = createRateLimiter(60, 60 * 60 * 1000); // 60 account actions / hour / admin

async function sendInvite(user: { id: string; email: string; name: string }) {
  const token = await issueToken(user.id, "RESET_PASSWORD", INVITE_TTL);
  const link = `${env().APP_URL}/reset-password?token=${token}`;
  // Email is a convenience. If it fails the admin still has the link on screen.
  const emailed = await sendMailQuietly({
    to: user.email,
    subject: "Set your password",
    text: `Hello ${user.name},

An account has been created for you. Set your password here:
${link}

This link works once and expires in 72 hours.`,
  });
  return { link, emailed };
}

export async function createUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  if (!limiter(admin.id).ok) return { error: "Too many account changes. Please wait." };
  const p = parseForm(createUserSchema, fd);
  if ("error" in p) return p;
  const d = p.data;

  if (await db.user.findUnique({ where: { email: d.email }, select: { id: true } })) return { error: "An account with that email already exists." };
  if (d.rollNo && (await db.user.findUnique({ where: { rollNo: d.rollNo }, select: { id: true } }))) return { error: "That roll number is already in use." };

  let enrol: { courseId: string; semester: number } | null = null;
  if (d.role === "STUDENT" && d.courseId) {
    const sem = Number(d.semester ?? 1);
    const course = await db.course.findUnique({ where: { id: d.courseId }, select: { semesters: true } });
    if (!course) return { error: "Unknown programme." };
    if (sem < 1 || sem > course.semesters) return { error: `Semester must be between 1 and ${course.semesters}.` };
    enrol = { courseId: d.courseId, semester: sem };
  }

  // Nobody knows this password. The person sets their own through the invite link.
  const user = await db.user.create({
    data: {
      name: d.name,
      email: d.email,
      role: d.role,
      rollNo: d.role === "STUDENT" ? (d.rollNo ?? null) : null,
      designation: d.role === "FACULTY" || d.role === "ADMIN" ? (d.designation ?? null) : null,
      passwordHash: await hashPassword(randomBytes(32).toString("hex")),
      emailVerifiedAt: new Date(), // the admin vouches for the address
      ...(enrol ? { enrolments: { create: enrol } } : {}),
    },
    select: { id: true, email: true, name: true },
  });
  const { link, emailed } = await sendInvite(user);
  await audit("user.create", admin.id, { id: user.id, role: d.role });
  revalidatePath("/dashboard/admin/users");
  return { ok: `Account created${emailed ? "" : " (the email could not be sent, so share this link yourself)"}. Setup link (shown once, valid 72 hours): ${link}` };
}

export async function updateUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  if (!limiter(admin.id).ok) return { error: "Too many account changes. Please wait." };
  const p = parseForm(updateUserSchema, fd);
  if ("error" in p) return p;
  const d = p.data;
  const target = await db.user.findUnique({ where: { id: d.id }, select: { id: true, role: true, status: true } });
  if (!target) return { error: "User not found." };

  if (d.status === "DISABLED" && target.status === "ACTIVE") {
    if (target.id === admin.id) return { error: "You cannot disable your own account." };
    if (target.role === "ADMIN" && (await db.user.count({ where: { role: "ADMIN", status: "ACTIVE" } })) <= 1) {
      return { error: "At least one active admin must remain." };
    }
  }
  if (d.rollNo) {
    const clash = await db.user.findUnique({ where: { rollNo: d.rollNo }, select: { id: true } });
    if (clash && clash.id !== d.id) return { error: "That roll number is already in use." };
  }
  await db.user.update({
    where: { id: d.id },
    data: {
      name: d.name,
      status: d.status,
      rollNo: target.role === "STUDENT" ? (d.rollNo ?? null) : null,
      designation: target.role === "FACULTY" || target.role === "ADMIN" ? (d.designation ?? null) : null,
    },
  });
  if (d.status === "DISABLED") await db.session.deleteMany({ where: { userId: d.id } }); // sign them out now
  await audit("user.update", admin.id, { id: d.id, status: d.status });
  revalidatePath("/dashboard/admin/users");
  return { ok: "Saved." };
}

export async function sendSetupLinkAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  if (!limiter(admin.id).ok) return { error: "Too many account changes. Please wait." };
  const p = parseForm(idOnly, fd);
  if ("error" in p) return p;
  const user = await db.user.findUnique({ where: { id: p.data.id }, select: { id: true, email: true, name: true, status: true } });
  if (!user || user.status !== "ACTIVE") return { error: "That account is not active." };
  const { link } = await sendInvite(user);
  await audit("user.setup_link", admin.id, { id: user.id });
  return { ok: `New setup link (shown once, valid 72 hours): ${link}` };
}
