"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth/session";
import { studentCanAccess } from "@/lib/coursework-access";
import { submissionSchema } from "@/lib/coursework";
import { parseForm } from "@/lib/form";

export type FormState = { error?: string; ok?: string };

export async function submitAssignmentAction(_: FormState, fd: FormData): Promise<FormState> {
  // The student is always the session user; no student id is read from the form.
  const me = await requireRole("STUDENT");
  const p = parseForm(submissionSchema, fd);
  if ("error" in p) return p;

  const a = await db.assignment.findUnique({
    where: { id: p.data.assignmentId },
    include: { subject: { select: { courseId: true, semester: true } } },
  });
  // Same message whether it does not exist or is not theirs.
  if (!a || !(await studentCanAccess(me.id, a.subject))) return { error: "Assignment not found." };
  if (a.dueAt.getTime() < Date.now()) return { error: "The due date has passed. Submissions are closed." };

  const existing = await db.submission.findUnique({
    where: { assignmentId_studentId: { assignmentId: a.id, studentId: me.id } },
    select: { gradedAt: true },
  });
  if (existing?.gradedAt) return { error: "This submission has already been graded and can no longer be changed." };

  const data = { text: p.data.text ?? null, url: p.data.url ?? null, submittedAt: new Date() };
  await db.submission.upsert({
    where: { assignmentId_studentId: { assignmentId: a.id, studentId: me.id } },
    create: { assignmentId: a.id, studentId: me.id, ...data },
    update: data,
  });
  await audit("submission.save", me.id, { assignmentId: a.id });
  revalidatePath(`/dashboard/student/assignments/${a.id}`);
  return { ok: existing ? "Submission updated." : "Submitted. You can edit it until the due date." };
}
