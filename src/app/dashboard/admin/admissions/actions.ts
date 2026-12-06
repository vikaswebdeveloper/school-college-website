"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth/session";
import { admissionCsvHeaders, admissionRecordSchema, type AdmissionRecordInput } from "@/lib/admissions";
import { idField, confirmField } from "@/lib/academics";
import { parseCsv } from "@/lib/csv";
import { parseForm } from "@/lib/form";

export type FormState = { error?: string; ok?: string };

// Statuses that may appear on the public merit list once published.
const LISTED = ["SELECTED", "ADMITTED"] as const;
const isListed = (s: string) => (LISTED as readonly string[]).includes(s);

// Admission records contain personal data: every action re-checks ADMIN.

const toData = (r: AdmissionRecordInput) => ({
  reference: r.reference,
  fullName: r.fullName,
  email: r.email ?? null,
  phone: r.phone ?? null,
  program: r.program,
  status: r.status,
  meritRank: r.meritRank ?? null,
  remarks: r.remarks ?? null,
});

export async function createAdmissionRecordAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parseForm(admissionRecordSchema, fd);
  if ("error" in p) return p;
  try {
    const r = await db.admissionRecord.create({ data: toData(p.data) });
    await audit("admission.create", admin.id, { id: r.id });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "A record with that reference already exists." };
    throw e;
  }
  revalidatePath("/dashboard/admin/admissions");
  return { ok: "Record added." };
}

export async function updateAdmissionRecordAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parseForm(admissionRecordSchema.extend({ id: idField }), fd);
  if ("error" in p) return p;
  const { id, ...rest } = p.data;
  try {
    const res = await db.admissionRecord.updateMany({
      where: { id },
      data: { ...toData(rest), ...(isListed(rest.status) ? {} : { meritPublishedAt: null }) }, // leaving the list retracts it
    });
    if (!res.count) return { error: "Record not found." };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "Another record already uses that reference." };
    throw e;
  }
  await audit("admission.update", admin.id, { id });
  revalidatePath("/dashboard/admin/admissions");
  revalidatePath("/admissions/merit-list");
  return { ok: "Record updated." };
}

export async function deleteAdmissionRecordAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parseForm(z.object({ id: idField, confirm: confirmField }), fd);
  if ("error" in p) return p;
  const res = await db.admissionRecord.deleteMany({ where: { id: p.data.id } });
  if (res.count) await audit("admission.delete", admin.id, { id: p.data.id });
  revalidatePath("/dashboard/admin/admissions");
  revalidatePath("/admissions/merit-list");
  redirect("/dashboard/admin/admissions");
}

/** All-or-nothing: if any row is invalid, nothing is written. */
export async function importAdmissionRecordsAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const csv = parseCsv(String(fd.get("csv") ?? ""), admissionCsvHeaders);
  if ("error" in csv) return { error: csv.error };

  const errors: string[] = [];
  const good: AdmissionRecordInput[] = [];
  const seen = new Set<string>();
  for (const { line, values } of csv.rows) {
    const r = admissionRecordSchema.safeParse({
      reference: values.reference,
      fullName: values.full_name,
      email: values.email,
      phone: values.phone,
      program: values.program,
      status: values.status.toUpperCase(),
      meritRank: values.merit_rank,
      remarks: values.remarks,
    });
    if (!r.success) {
      errors.push(`Line ${line}: ${r.error.issues[0]?.message ?? "invalid"}`);
    } else if (seen.has(r.data.reference)) {
      errors.push(`Line ${line}: reference ${r.data.reference} appears twice in this import`);
    } else {
      seen.add(r.data.reference);
      good.push(r.data);
    }
  }
  if (errors.length) {
    return { error: `Nothing was imported. ${errors.slice(0, 8).join(" | ")}${errors.length > 8 ? ` | ...and ${errors.length - 8} more` : ""}` };
  }

  await db.$transaction(
    good.map((r) =>
      db.admissionRecord.upsert({
        where: { reference: r.reference },
        create: toData(r),
        update: { ...toData(r), ...(isListed(r.status) ? {} : { meritPublishedAt: null }) },
      }),
    ),
  );
  await audit("admission.import", admin.id, { rows: good.length });
  revalidatePath("/dashboard/admin/admissions");
  return { ok: `Imported ${good.length} record(s) (existing references were updated).` };
}

export async function publishMeritListAction() {
  const admin = await requireRole("ADMIN");
  const res = await db.admissionRecord.updateMany({
    where: { status: { in: [...LISTED] }, meritPublishedAt: null },
    data: { meritPublishedAt: new Date() },
  });
  await audit("meritlist.publish", admin.id, { count: res.count });
  revalidatePath("/admissions/merit-list");
  revalidatePath("/dashboard/admin/admissions");
}
