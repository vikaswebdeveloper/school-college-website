import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { createCourseAction } from "../actions";

export default async function CoursesPage() {
  await requireRole("ADMIN");
  const [rows, depts] = await Promise.all([
    db.course.findMany({ orderBy: { name: "asc" }, include: { department: { select: { name: true } }, _count: { select: { subjects: true, enrolments: true } } }, take: 200 }),
    db.department.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true }, take: 200 }),
  ]);
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-semibold text-brand">Courses</h1>
        <ul className="mt-4 divide-y divide-line rounded border border-line text-sm">
          {rows.length === 0 && <li className="p-4 text-muted">No courses yet.</li>}
          {rows.map((c) => (
            <li key={c.id} className="p-3">
              <p><span className="font-mono text-muted">{c.code}</span> {c.name} · <Link className="text-brand underline" href={`/dashboard/admin/academics/courses/${c.id}`}>Edit</Link></p>
              <p className="text-xs text-muted">{c.department.name} · {c.semesters} semesters · {c._count.subjects} subjects · {c._count.enrolments} enrolments</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded border border-line p-4">
        <h2 className="mb-3 font-semibold">Add course</h2>
        {depts.length === 0 ? <p className="text-sm text-muted">Create a department first.</p> : (
          <ActionForm
            action={createCourseAction}
            submit="Create"
            fields={[
              { name: "code", label: "Code" },
              { name: "name", label: "Name" },
              { name: "departmentId", label: "Department", type: "select", options: depts.map((d) => ({ value: d.id, label: d.name })) },
              { name: "semesters", label: "Number of semesters", type: "number" },
            ]}
          />
        )}
      </div>
    </section>
  );
}
