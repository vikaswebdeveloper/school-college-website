import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { ATTENDANCE_THRESHOLD, isLow, pct } from "@/lib/attendance";

export default async function ClassRoster({ params }: { params: Promise<{ subjectId: string }> }) {
  const me = await requireRole("FACULTY");
  const { subjectId } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(subjectId)) notFound();

  // Authorisation: the subject must be assigned to THIS faculty member.
  // Any other subject returns 404, so other classes' existence is not revealed.
  const assignment = await db.subjectAssignment.findUnique({
    where: { userId_subjectId: { userId: me.id, subjectId } },
    include: { subject: true },
  });
  if (!assignment) notFound();
  const { subject } = assignment;

  const students = await db.enrolment.findMany({
    where: { courseId: subject.courseId, semester: subject.semester, status: "ACTIVE" },
    select: { user: { select: { id: true, name: true, email: true, rollNo: true } } },
    orderBy: { user: { name: "asc" } },
    take: 500,
  });

  // Attendance so far for this subject, per student (only this faculty member's own subject).
  const totals = await db.attendanceRecord.groupBy({
    by: ["studentId"],
    where: { subjectId, studentId: { in: students.map((s) => s.user.id) } },
    _sum: { held: true, attended: true },
  });
  const att = new Map(totals.map((t) => [t.studentId, pct(t._sum.attended ?? 0, t._sum.held ?? 0)]));
  const low = students.filter((s) => isLow(att.get(s.user.id) ?? null)).length;

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/dashboard/faculty/classes" className="text-sm text-brand underline">← My classes</Link>
      <h1 className="mt-2 text-2xl font-semibold text-brand">{subject.code} {subject.name}</h1>
      <p className="text-sm text-muted">Semester {subject.semester} · {students.length} students</p>
      <p className="mt-1 text-sm text-muted">{low} below {ATTENDANCE_THRESHOLD}% attendance</p>
      <div className="mt-6 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead className="bg-surface text-muted"><tr><th className="p-3">Roll no</th><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Attendance</th></tr></thead>
          <tbody className="divide-y divide-line">
            {students.length === 0 && <tr><td colSpan={4} className="p-4 text-muted">No students enrolled yet.</td></tr>}
            {students.map((s) => {
              const a = att.get(s.user.id) ?? null;
              return (
                <tr key={s.user.id}>
                  <td className="p-3 font-mono text-xs">{s.user.rollNo ?? "-"}</td>
                  <td className="p-3 font-medium">{s.user.name}</td>
                  <td className="p-3 text-muted">{s.user.email}</td>
                  <td className={`p-3 ${isLow(a) ? "font-medium text-red-700" : ""}`}>{a === null ? "-" : `${a}%`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
