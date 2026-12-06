"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth/session";
import { isAssigned } from "@/lib/coursework-access";
import { assignmentSchema, gradeSchema, idSchema, materialSchema } from "@/lib/coursework";
import { parseForm } from "@/lib/form";
import { attendedSchema, sheetHeaderSchema, monthKey } from "@/lib/attendance";
import { importAttendance } from "@/lib/attendance-import";

export type FormState = { error?: string; ok?: string };

// Every action re-checks the role AND that the faculty member teaches the subject.

export async function createMaterialAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireRole("FACULTY");
  const p = parseForm(materialSchema, fd);
  if ("error" in p) return p;
  if (!(await isAssigned(me.id, p.data.subjectId))) return { error: "You are not assigned to that subject." };
  const m = await db.material.create({
    data: { ...p.data, description: p.data.description ?? null, url: p.data.url ?? null, authorId: me.id },
  });
  await audit("material.create", me.id, { id: m.id });
  revalidatePath("/dashboard/faculty/materials");
  return { ok: "Material posted." };
}

export async function deleteMaterialAction(fd: FormData) {
  const me = await requireRole("FACULTY");
  const p = parseForm(idSchema, fd);
  if ("error" in p) return;
  const m = await db.material.findUnique({ where: { id: p.data.id }, select: { subjectId: true } });
  if (!m || !(await isAssigned(me.id, m.subjectId))) return;
  await db.material.delete({ where: { id: p.data.id } });
  await audit("material.delete", me.id, { id: p.data.id });
  revalidatePath("/dashboard/faculty/materials");
}

export async function createAssignmentAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireRole("FACULTY");
  const p = parseForm(assignmentSchema, fd);
  if ("error" in p) return p;
  if (!(await isAssigned(me.id, p.data.subjectId))) return { error: "You are not assigned to that subject." };
  const a = await db.assignment.create({ data: { ...p.data, authorId: me.id } });
  await audit("assignment.post", me.id, { id: a.id });
  revalidatePath("/dashboard/faculty/assignments");
  return { ok: "Assignment posted." };
}

export async function deleteAssignmentAction(fd: FormData) {
  const me = await requireRole("FACULTY");
  const p = parseForm(idSchema, fd);
  if ("error" in p) return;
  const a = await db.assignment.findUnique({ where: { id: p.data.id }, select: { subjectId: true, _count: { select: { submissions: true } } } });
  // Never delete work students have already handed in.
  if (!a || a._count.submissions > 0 || !(await isAssigned(me.id, a.subjectId))) return;
  await db.assignment.delete({ where: { id: p.data.id } });
  await audit("assignment.delete", me.id, { id: p.data.id });
  revalidatePath("/dashboard/faculty/assignments");
}

export async function gradeSubmissionAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireRole("FACULTY");
  const p = parseForm(gradeSchema, fd);
  if ("error" in p) return p;
  const sub = await db.submission.findUnique({
    where: { id: p.data.submissionId },
    include: { assignment: { select: { subjectId: true, maxMarks: true } } },
  });
  if (!sub || !(await isAssigned(me.id, sub.assignment.subjectId))) return { error: "Submission not found." };
  if (p.data.marks > sub.assignment.maxMarks) return { error: `Marks cannot exceed ${sub.assignment.maxMarks}.` };
  await db.submission.update({
    where: { id: sub.id },
    data: { marks: p.data.marks, feedback: p.data.feedback ?? null, gradedAt: new Date() },
  });
  await audit("submission.grade", me.id, { id: sub.id });
  revalidatePath(`/dashboard/faculty/assignments/${sub.assignmentId}`);
  return { ok: "Grade saved." };
}

// ---------- Attendance (taken offline; entered here as monthly totals) ----------

/** One subject + month: classes held once, attended count per student. */
export async function saveAttendanceSheetAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireRole("FACULTY");
  const head = parseForm(sheetHeaderSchema, fd);
  if ("error" in head) return head;
  const { subjectId, month, held } = head.data;
  if (!(await isAssigned(me.id, subjectId))) return { error: "You are not assigned to that subject." };

  const subject = await db.subject.findUnique({ where: { id: subjectId }, select: { courseId: true, semester: true } });
  if (!subject) return { error: "Subject not found." };
  // Roster is rebuilt on the server: a student id that is not on it is rejected.
  const roster = new Set(
    (await db.enrolment.findMany({
      where: { courseId: subject.courseId, semester: subject.semester, status: "ACTIVE" },
      select: { userId: true },
      take: 1000,
    })).map((e) => e.userId),
  );

  const writes: { studentId: string; attended: number }[] = [];
  for (const [key, value] of fd.entries()) {
    if (!key.startsWith("attended:") || typeof value !== "string") continue;
    const studentId = key.slice("attended:".length);
    if (!roster.has(studentId)) return { error: "The sheet contains a student who is not on this class list. Reload the page." };
    if (value.trim() === "") continue; // not entered: leave as is
    const n = attendedSchema.safeParse(value);
    if (!n.success) return { error: n.error.issues[0]?.message ?? "Invalid attendance value." };
    if (n.data > held) return { error: `Attended (${n.data}) cannot be more than classes held (${held}).` };
    writes.push({ studentId, attended: n.data });
  }
  if (writes.length === 0) return { error: "Enter attendance for at least one student." };

  await db.$transaction(
    writes.map((w) =>
      db.attendanceRecord.upsert({
        where: { studentId_subjectId_month: { studentId: w.studentId, subjectId, month } },
        create: { studentId: w.studentId, subjectId, month, held, attended: w.attended, enteredById: me.id },
        update: { held, attended: w.attended, enteredById: me.id },
      }),
    ),
  );
  await audit("attendance.sheet", me.id, { subjectId, month: monthKey(month), rows: writes.length });
  revalidatePath("/dashboard/faculty/attendance");
  return { ok: `Saved attendance for ${writes.length} student(s).` };
}

export async function importAttendanceFacultyAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireRole("FACULTY");
  const r = await importAttendance(String(fd.get("csv") ?? ""), { id: me.id, role: "FACULTY" });
  if (r.ok) await audit("attendance.import", me.id);
  revalidatePath("/dashboard/faculty/attendance");
  return r;
}
