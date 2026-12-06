"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth/session";
import { parseForm } from "@/lib/form";
import { eventSchema } from "@/lib/site-content";

export type FormState = { error?: string; ok?: string };

const refresh = () => { revalidatePath("/"); revalidatePath("/events"); revalidatePath("/dashboard/admin/events"); };

export async function createEventAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parseForm(eventSchema, fd);
  if ("error" in p) return p;
  const e = await db.event.create({ data: p.data });
  await audit("event.create", admin.id, { id: e.id });
  refresh();
  return { ok: "Event added." };
}

export async function deleteEventAction(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const p = parseForm(z.object({ id: z.string().min(10).max(40) }), fd);
  if ("error" in p) return;
  await db.event.deleteMany({ where: { id: p.data.id } });
  await audit("event.delete", admin.id, { id: p.data.id });
  refresh();
}
