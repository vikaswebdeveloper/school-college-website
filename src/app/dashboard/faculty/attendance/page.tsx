import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { attendanceCsvHeaders, monthKey } from "@/lib/attendance";
import { importAttendanceFacultyAction, saveAttendanceSheetAction } from "../actions";

export default async function FacultyAttendance({ searchParams }: { searchParams: Promise<{ subject?: string; month?: string }> }) {
  const me = await requireRole("FACULTY");
  const sp = await searchParams;
  const mine = await db.subjectAssignment.findMany({
    where: { userId: me.id },
    include: { subject: { select: { id: true, code: true, name: true, courseId: true, semester: true } } },
    orderBy: { subject: { code: "asc" } },
    take: 100,
  });
  const month = typeof sp.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : monthKey(new Date());
  // Only a subject this faculty member teaches can be opened.
  const chosen = mine.find((m) => m.subject.id === sp.subject)?.subject;

  const roster = chosen
    ? await db.enrolment.findMany({
        where: { courseId: chosen.courseId, semester: chosen.semester, status: "ACTIVE" },
        select: { user: { select: { id: true, name: true } } },
        orderBy: { user: { name: "asc" } },
        take: 500,
      })
    : [];
  const existing = chosen
    ? await db.attendanceRecord.findMany({ where: { subjectId: chosen.id, month: new Date(`${month}-01T00:00:00Z`) }, select: { studentId: true, held: true, attended: true }, take: 1000 })
    : [];
  const byStudent = new Map(existing.map((e) => [e.studentId, e]));
  const held = existing.at(0)?.held;

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-brand">Attendance</h1>
      <p className="mt-1 text-sm text-muted">Attendance is taken offline. Enter the monthly totals here so students can see them.</p>

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3 rounded border border-line p-4 text-sm">
        <label>Subject
          <select name="subject" defaultValue={chosen?.id ?? ""} className="mt-1 block rounded border border-line px-3 py-2">
            <option value="">Select…</option>
            {mine.map((m) => <option key={m.subject.id} value={m.subject.id}>{m.subject.code} - {m.subject.name}</option>)}
          </select>
        </label>
        <label>Month
          <input type="month" name="month" defaultValue={month} className="mt-1 block rounded border border-line px-3 py-2" />
        </label>
        <button className="rounded bg-brand px-4 py-2 font-medium text-white">Open sheet</button>
      </form>

      {mine.length === 0 && <p className="mt-6 text-sm text-muted">You have no assigned subjects yet.</p>}

      {chosen && (
        <div className="mt-6 rounded border border-line p-4">
          <h2 className="font-semibold">{chosen.code} {chosen.name} · {month}</h2>
          {roster.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No students are enrolled in this subject&apos;s semester yet.</p>
          ) : (
            <div className="mt-3">
              <ActionForm
                action={saveAttendanceSheetAction}
                submit="Save attendance"
                hidden={{ subjectId: chosen.id, month }}
                fields={[
                  { name: "held", label: "Classes held this month", type: "number", defaultValue: held != null ? String(held) : "" },
                  ...roster.map((r) => ({
                    name: `attended:${r.user.id}`,
                    label: `${r.user.name}: classes attended`,
                    type: "number" as const,
                    required: false,
                    defaultValue: byStudent.has(r.user.id) ? String(byStudent.get(r.user.id)?.attended ?? "") : "",
                  })),
                ]}
              />
            </div>
          )}
        </div>
      )}

      <div className="mt-8 rounded border border-line p-4">
        <h2 className="mb-1 font-semibold">Bulk import (CSV)</h2>
        <p className="mb-3 text-xs text-muted">
          First line must be exactly: <code>{attendanceCsvHeaders.join(",")}</code>. Month is YYYY-MM. Only your own subjects are accepted. If any row is wrong, nothing is saved.
        </p>
        <ActionForm action={importAttendanceFacultyAction} submit="Import" fields={[{ name: "csv", label: "CSV data", type: "textarea" }]} />
      </div>
    </section>
  );
}
