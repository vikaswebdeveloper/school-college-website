import "server-only";
import { db } from "@/lib/db";
import { attendanceCsvHeaders, attendanceRowSchema } from "@/lib/attendance";
import { parseCsv } from "@/lib/csv";

type Actor = { id: string; role: "ADMIN" | "FACULTY" };
export type ImportResult = { error?: string; ok?: string };

/**
 * Import monthly attendance totals from pasted CSV.
 * All-or-nothing: any invalid row means nothing is written.
 * Faculty may only import for subjects they teach; admins for any subject.
 */
export async function importAttendance(csvText: string, actor: Actor): Promise<ImportResult> {
  const csv = parseCsv(csvText, attendanceCsvHeaders);
  if ("error" in csv) return { error: csv.error };

  type Row = { line: number; email: string; code: string; month: Date; held: number; attended: number };
  const errors: string[] = [];
  const parsed: Row[] = [];
  for (const { line, values } of csv.rows) {
    const r = attendanceRowSchema.safeParse(values);
    if (!r.success) errors.push(`Line ${line}: ${r.error.issues[0]?.message ?? "invalid"}`);
    else parsed.push({ line, email: r.data.email, code: r.data.subject_code, month: r.data.month, held: r.data.held, attended: r.data.attended });
  }
  if (errors.length) return { error: fail(errors) };

  const [students, subjects] = await Promise.all([
    db.user.findMany({
      where: { email: { in: [...new Set(parsed.map((r) => r.email))] }, role: "STUDENT", status: "ACTIVE" },
      select: { id: true, email: true },
    }),
    db.subject.findMany({
      where: { code: { in: [...new Set(parsed.map((r) => r.code))] } },
      select: { id: true, code: true, courseId: true, semester: true },
    }),
  ]);
  const studentByEmail = new Map(students.map((s) => [s.email, s.id]));
  const subjectByCode = new Map(subjects.map((s) => [s.code, s]));

  const taught =
    actor.role === "FACULTY"
      ? new Set((await db.subjectAssignment.findMany({ where: { userId: actor.id }, select: { subjectId: true } })).map((a) => a.subjectId))
      : null;

  const enrolments = await db.enrolment.findMany({
    where: { userId: { in: students.map((s) => s.id) }, status: "ACTIVE" },
    select: { userId: true, courseId: true, semester: true },
  });

  const seen = new Set<string>();
  const writes: { studentId: string; subjectId: string; month: Date; held: number; attended: number }[] = [];
  for (const r of parsed) {
    const studentId = studentByEmail.get(r.email);
    const subject = subjectByCode.get(r.code);
    if (!studentId) { errors.push(`Line ${r.line}: no active student with that email`); continue; }
    if (!subject) { errors.push(`Line ${r.line}: unknown subject code ${r.code}`); continue; }
    if (taught && !taught.has(subject.id)) { errors.push(`Line ${r.line}: you are not assigned to ${r.code}`); continue; }
    if (!enrolments.some((e) => e.userId === studentId && e.courseId === subject.courseId && e.semester >= subject.semester)) {
      errors.push(`Line ${r.line}: that student is not enrolled for ${r.code}`);
      continue;
    }
    const key = `${studentId}|${subject.id}|${r.month.toISOString()}`;
    if (seen.has(key)) { errors.push(`Line ${r.line}: duplicate student/subject/month in this import`); continue; }
    seen.add(key);
    writes.push({ studentId, subjectId: subject.id, month: r.month, held: r.held, attended: r.attended });
  }
  if (errors.length) return { error: fail(errors) };

  await db.$transaction(
    writes.map((w) =>
      db.attendanceRecord.upsert({
        where: { studentId_subjectId_month: { studentId: w.studentId, subjectId: w.subjectId, month: w.month } },
        create: { ...w, enteredById: actor.id },
        update: { held: w.held, attended: w.attended, enteredById: actor.id },
      }),
    ),
  );
  return { ok: `Saved ${writes.length} attendance record(s).` };
}

const fail = (errors: string[]) =>
  `Nothing was saved. ${errors.slice(0, 8).join(" | ")}${errors.length > 8 ? ` | ...and ${errors.length - 8} more` : ""}`;
