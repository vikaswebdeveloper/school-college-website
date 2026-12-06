import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { enrolStudentAction, withdrawEnrolmentAction } from "../actions";

export default async function EnrolmentsPage() {
  await requireRole("ADMIN");
  const [rows, courses] = await Promise.all([
    db.enrolment.findMany({
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true, email: true } }, course: { select: { code: true } } },
      take: 200,
    }),
    db.course.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, code: true }, take: 200 }),
  ]);
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-semibold text-brand">Enrolments</h1>
        <ul className="mt-4 divide-y divide-line rounded border border-line text-sm">
          {rows.length === 0 && <li className="p-3 text-muted">No enrolments yet.</li>}
          {rows.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 p-3">
              <span>
                {e.user.name} <span className="text-muted">· {e.user.email}</span>
                <span className="block text-xs text-muted">{e.course.code} · Semester {e.semester} · {e.status}</span>
              </span>
              {e.status === "ACTIVE" && (
                <form action={withdrawEnrolmentAction}>
                  <input type="hidden" name="id" value={e.id} />
                  <button className="rounded border border-line px-3 py-1 text-xs hover:bg-surface">Withdraw</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded border border-line p-4">
        <h2 className="mb-3 font-semibold">Enrol a student</h2>
        {courses.length === 0 ? <p className="text-sm text-muted">Create a course first.</p> : (
          <ActionForm
            action={enrolStudentAction}
            submit="Enrol"
            fields={[
              { name: "email", label: "Student email", type: "email" },
              { name: "courseId", label: "Course", type: "select", options: courses.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` })) },
              { name: "semester", label: "Current semester", type: "number" },
            ]}
          />
        )}
      </div>
    </section>
  );
}
