"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth/session";
import { parseForm } from "@/lib/form";
import { noticeSchema } from "@/lib/site-content";

export type FormState = { error?: string; ok?: string };

// Public pages are cached; refresh them after a change.
const refresh = () => { revalidatePath("/"); revalidatePath("/news", "layout"); };

export async function createNoticeAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parseForm(noticeSchema, fd);
  if ("error" in p) return p;
  const n = await db.notice.create({ data: p.data });
  await audit("notice.create", admin.id, { id: n.id });
  refresh();
  revalidatePath("/dashboard/admin/notices");
  return { ok: "Published." };
}

export async function deleteNoticeAction(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const p = parseForm(z.object({ id: z.string().min(10).max(40) }), fd);
  if ("error" in p) return;
  await db.notice.deleteMany({ where: { id: p.data.id } });
  await audit("notice.delete", admin.id, { id: p.data.id });
  refresh();
  revalidatePath("/dashboard/admin/notices");
}
