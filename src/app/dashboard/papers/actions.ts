"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth/session";
import { isAssigned } from "@/lib/coursework-access";
import { MAX_PDF_BYTES, paperKey, validatePdf } from "@/lib/files";
import { parseForm, wholeNumber } from "@/lib/form";
import { createRateLimiter } from "@/lib/security";
import { deleteObject, putPdf } from "@/lib/storage";

export type FormState = { error?: string; ok?: string };

const limiter = createRateLimiter(20, 10 * 60 * 1000); // 20 uploads / 10 min / user

const uploadSchema = z.object({
  subjectId: z.string().min(10).max(40),
  year: wholeNumber("Enter the exam year").refine((y) => y >= 2000 && y <= new Date().getUTCFullYear(), "Enter a valid year"),
  exam: z.enum(["End semester", "Mid semester"]),
});

// Role is checked here, not only in the page. Faculty may only touch subjects they teach.
async function canManage(me: { id: string; role: string }, subjectId: string) {
  return me.role === "ADMIN" || (await isAssigned(me.id, subjectId));
}

export async function uploadPaperAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireRole("ADMIN", "FACULTY");
  if (!limiter(me.id).ok) return { error: "Too many uploads. Please wait a few minutes." };
  const p = parseForm(uploadSchema, fd);
  if ("error" in p) return p;
  if (!(await canManage(me, p.data.subjectId))) return { error: "You are not assigned to that subject." };

  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a PDF file." };
  if (file.size > MAX_PDF_BYTES) return { error: "The file is larger than 8 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const v = validatePdf(bytes);
  if (!v.ok) return { error: v.error };

  const subject = await db.subject.findUnique({ where: { id: p.data.subjectId }, select: { id: true } });
  if (!subject) return { error: "Unknown subject." };

  const paper = await db.questionPaper.upsert({
    where: { subjectId_year_exam: p.data },
    create: p.data,
    update: {},
    select: { id: true, fileKey: true },
  });
  const key = paperKey(paper.id, randomUUID());
  try {
    await putPdf(key, bytes);
  } catch {
    return { error: "Could not store the file. Please try again." };
  }
  await db.questionPaper.update({ where: { id: paper.id }, data: { fileKey: key } });
  if (paper.fileKey) await deleteObject(paper.fileKey).catch(() => {}); // replaced file
  await audit("paper.upload", me.id, { id: paper.id });
  revalidatePath("/dashboard/papers");
  revalidatePath("/academics/pyq", "layout");
  return { ok: "Question paper uploaded." };
}

export async function removePaperFileAction(fd: FormData) {
  const me = await requireRole("ADMIN", "FACULTY");
  const p = parseForm(z.object({ id: z.string().min(10).max(40) }), fd);
  if ("error" in p) return;
  const paper = await db.questionPaper.findUnique({ where: { id: p.data.id }, select: { subjectId: true, fileKey: true } });
  if (!paper?.fileKey || !(await canManage(me, paper.subjectId))) return;
  await db.questionPaper.update({ where: { id: p.data.id }, data: { fileKey: null } });
  await deleteObject(paper.fileKey).catch(() => {});
  await audit("paper.remove", me.id, { id: p.data.id });
  revalidatePath("/dashboard/papers");
  revalidatePath("/academics/pyq", "layout");
}
