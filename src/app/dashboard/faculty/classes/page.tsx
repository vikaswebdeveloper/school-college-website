import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";

export default async function FacultyClasses() {
  const me = await requireRole("FACULTY");
  // Scoped to the logged-in faculty member only.
  const rows = await db.subjectAssignment.findMany({
    where: { userId: me.id },
    include: { subject: { include: { course: { select: { code: true, name: true } } } } },
    orderBy: { subject: { code: "asc" } },
    take: 100,
  });
  const counts = await Promise.all(
    rows.map((r) => db.enrolment.count({ where: { courseId: r.subject.courseId, semester: r.subject.semester, status: "ACTIVE" } })),
  );
  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-brand">My Classes</h1>
      <ul className="mt-6 divide-y divide-line rounded border border-line text-sm">
        {rows.length === 0 && <li className="p-4 text-muted">You have not been assigned any subjects yet.</li>}
        {rows.map((r, i) => (
          <li key={r.id} className="flex items-center justify-between p-4">
            <span>
              <span className="font-mono text-muted">{r.subject.code}</span> {r.subject.name}
              <span className="block text-xs text-muted">{r.subject.course.name} · Semester {r.subject.semester}</span>
            </span>
            <Link href={`/dashboard/faculty/classes/${r.subject.id}`} className="text-brand underline">{counts.at(i)} students</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
