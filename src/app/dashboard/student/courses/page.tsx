import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";

export default async function StudentCourses() {
  const me = await requireRole("STUDENT");
  // Scoped to the logged-in student's own enrolments.
  const enrolments = await db.enrolment.findMany({
    where: { userId: me.id, status: "ACTIVE" },
    include: {
      course: {
        select: {
          code: true,
          name: true,
          department: { select: { name: true } },
          subjects: {
            select: { id: true, code: true, name: true, semester: true, credits: true, assignments: { select: { user: { select: { name: true } } } } },
            orderBy: { code: "asc" },
          },
        },
      },
    },
  });

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-brand">My Courses</h1>
      {enrolments.length === 0 && <p className="mt-6 text-sm text-muted">You are not enrolled in a course yet. The admissions office enrols students after admission.</p>}
      {enrolments.map((e) => {
        const current = e.course.subjects.filter((s) => s.semester === e.semester);
        return (
          <div key={e.id} className="mt-6 rounded border border-line">
            <div className="border-b border-line bg-surface p-4">
              <h2 className="font-semibold">{e.course.name}</h2>
              <p className="text-xs text-muted">{e.course.department.name} · Semester {e.semester}</p>
            </div>
            <ul className="divide-y divide-line text-sm">
              {current.length === 0 && <li className="p-4 text-muted">No subjects have been added for this semester yet.</li>}
              {current.map((s) => (
                <li key={s.id} className="flex justify-between gap-3 p-4">
                  <span><span className="font-mono text-muted">{s.code}</span> {s.name}</span>
                  <span className="text-right text-muted">
                    {s.credits} cr
                    {s.assignments.length > 0 && <span className="block text-xs">{s.assignments.map((a) => a.user.name).join(", ")}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
