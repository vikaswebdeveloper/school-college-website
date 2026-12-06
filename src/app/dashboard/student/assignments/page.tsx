import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { fmtDateTime, isPast } from "@/lib/format";

export default async function StudentAssignments() {
  const me = await requireRole("STUDENT");
  const enr = await db.enrolment.findMany({ where: { userId: me.id, status: "ACTIVE" }, select: { courseId: true, semester: true } });
  const rows =
    enr.length === 0
      ? []
      : await db.assignment.findMany({
          where: { subject: { OR: enr.map((e) => ({ courseId: e.courseId, semester: { lte: e.semester } })) } },
          include: { subject: { select: { code: true } }, submissions: { where: { studentId: me.id }, select: { marks: true, gradedAt: true } } },
          orderBy: { dueAt: "desc" },
          take: 200,
        });
  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-brand">Assignments</h1>
      <ul className="mt-6 divide-y divide-line rounded border border-line text-sm">
        {rows.length === 0 && <li className="p-4 text-muted">No assignments yet.</li>}
        {rows.map((a) => {
          const s = a.submissions.at(0);
          const state = s?.gradedAt ? `Graded ${s.marks}/${a.maxMarks}` : s ? "Submitted" : isPast(a.dueAt) ? "Missed" : "To do";
          return (
            <li key={a.id} className="flex items-center justify-between gap-3 p-4">
              <span>
                <Link className="font-medium text-brand underline" href={`/dashboard/student/assignments/${a.id}`}>{a.title}</Link>{" "}
                <span className="font-mono text-xs text-muted">{a.subject.code}</span>
                <span className="block text-xs text-muted">Due {fmtDateTime(a.dueAt)}</span>
              </span>
              <span className="rounded border border-line px-2 py-1 text-xs">{state}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
