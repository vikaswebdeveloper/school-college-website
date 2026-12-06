"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth/session";
import { idField } from "@/lib/academics";
import { parseForm } from "@/lib/form";

// Every admin action re-checks the role: server actions are public POST endpoints.

export async function resolveEnquiryAction(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const p = parseForm(z.object({ id: idField }), fd);
  if ("error" in p) return;
  await db.enquiry.updateMany({ where: { id: p.data.id }, data: { status: "RESOLVED" } });
  await audit("enquiry.resolve", admin.id, { enquiryId: p.data.id });
  revalidatePath("/dashboard/admin/enquiries");
}
