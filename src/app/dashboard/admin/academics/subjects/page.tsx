import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { createSubjectAction } from "../actions";

export default async function SubjectsPage() {
  await requireRole("ADMIN");
  const [rows, courses] = await Promise.all([
    db.subject.findMany({ orderBy: [{ courseId: "asc" }, { semester: "asc" }, { code: "asc" }], include: { course: { select: { code: true } } }, take: 300 }),
    db.course.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, code: true }, take: 200 }),
  ]);
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-semibold text-brand">Subjects</h1>
        <ul className="mt-4 divide-y divide-line rounded border border-line text-sm">
          {rows.length === 0 && <li className="p-3 text-muted">No subjects yet.</li>}
          {rows.map((s) => (
            <li key={s.id} className="flex justify-between p-3">
              <span><span className="font-mono text-muted">{s.code}</span> {s.name}</span>
              <span className="text-muted">{s.course.code} · Sem {s.semester} · {s.credits} cr · <Link className="text-brand underline" href={`/dashboard/admin/academics/subjects/${s.id}`}>Edit</Link></span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded border border-line p-4">
        <h2 className="mb-3 font-semibold">Add subject</h2>
        {courses.length === 0 ? <p className="text-sm text-muted">Create a course first.</p> : (
          <ActionForm
            action={createSubjectAction}
            submit="Create"
            fields={[
              { name: "code", label: "Code" },
              { name: "name", label: "Name" },
              { name: "courseId", label: "Course", type: "select", options: courses.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` })) },
              { name: "semester", label: "Semester", type: "number" },
              { name: "credits", label: "Credits", type: "number" },
            ]}
          />
        )}
      </div>
    </section>
  );
}
