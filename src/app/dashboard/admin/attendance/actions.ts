"use server";

import { revalidatePath } from "next/cache";
import { audit, requireRole } from "@/lib/auth/session";
import { importAttendance } from "@/lib/attendance-import";

export type FormState = { error?: string; ok?: string };

export async function importAttendanceAdminAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const r = await importAttendance(String(fd.get("csv") ?? ""), { id: admin.id, role: "ADMIN" });
  if (r.ok) await audit("attendance.import", admin.id);
  revalidatePath("/dashboard/admin/attendance");
  return r;
}
