import "server-only";
import { db } from "@/lib/db";
import { parseCsv } from "@/lib/csv";
import { resultCsvHeaders, resultRowSchema } from "@/lib/results";

type Actor = { id: string; role: "ADMIN" | "FACULTY" };

/** Import published marks from pasted CSV. All-or-nothing. Faculty: own subjects only. */
export async function importResults(csvText: string, actor: Actor): Promise<{ error?: string; ok?: string }> {
  const csv = parseCsv(csvText, resultCsvHeaders);
  if ("error" in csv) return { error: csv.error };
  const errors: string[] = [];
  const parsed: { line: number; email: string; code: string; year: number; marks: number; max: number }[] = [];
  for (const { line, values } of csv.rows) {
    const r = resultRowSchema.safeParse(values);
    if (!r.success) errors.push(`Line ${line}: ${r.error.issues[0]?.message ?? "invalid"}`);
    else parsed.push({ line, email: r.data.email, code: r.data.subject_code, year: r.data.year, marks: r.data.marks, max: r.data.max_marks });
  }
  if (errors.length) return { error: fail(errors) };

  const [students, subjects] = await Promise.all([
    db.user.findMany({ where: { email: { in: [...new Set(parsed.map((r) => r.email))] }, role: "STUDENT", status: "ACTIVE" }, select: { id: true, email: true } }),
    db.subject.findMany({ where: { code: { in: [...new Set(parsed.map((r) => r.code))] } }, select: { id: true, code: true, courseId: true, semester: true } }),
  ]);
  const studentByEmail = new Map(students.map((s) => [s.email, s.id]));
  const subjectByCode = new Map(subjects.map((s) => [s.code, s]));
  const taught = actor.role === "FACULTY"
    ? new Set((await db.subjectAssignment.findMany({ where: { userId: actor.id }, select: { subjectId: true } })).map((a) => a.subjectId))
    : null;
  const enrolments = await db.enrolment.findMany({ where: { userId: { in: students.map((s) => s.id) } }, select: { userId: true, courseId: true } });

  const seen = new Set<string>();
  const writes: { studentId: string; subjectId: string; semester: number; year: number; marks: number; maxMarks: number }[] = [];
  for (const r of parsed) {
    const studentId = studentByEmail.get(r.email);
    const subject = subjectByCode.get(r.code);
    if (!studentId) { errors.push(`Line ${r.line}: no active student with that email`); continue; }
    if (!subject) { errors.push(`Line ${r.line}: unknown subject code ${r.code}`); continue; }
    if (taught && !taught.has(subject.id)) { errors.push(`Line ${r.line}: you are not assigned to ${r.code}`); continue; }
    if (!enrolments.some((e) => e.userId === studentId && e.courseId === subject.courseId)) { errors.push(`Line ${r.line}: that student is not in this course`); continue; }
    const key = `${studentId}|${subject.id}|${r.year}`;
    if (seen.has(key)) { errors.push(`Line ${r.line}: duplicate student/subject/year in this import`); continue; }
    seen.add(key);
    writes.push({ studentId, subjectId: subject.id, semester: subject.semester, year: r.year, marks: r.marks, maxMarks: r.max });
  }
  if (errors.length) return { error: fail(errors) };

  await db.$transaction(
    writes.map((w) =>
      db.examResult.upsert({
        where: { studentId_subjectId_year: { studentId: w.studentId, subjectId: w.subjectId, year: w.year } },
        create: w,
        update: { marks: w.marks, maxMarks: w.maxMarks, semester: w.semester },
      }),
    ),
  );
  return { ok: `Saved ${writes.length} result(s).` };
}

const fail = (errors: string[]) =>
  `Nothing was saved. ${errors.slice(0, 8).join(" | ")}${errors.length > 8 ? ` | ...and ${errors.length - 8} more` : ""}`;
