import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { deleteCourseAction, updateCourseAction } from "../../actions";

export default async function EditCourse({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const [c, depts] = await Promise.all([
    db.course.findUnique({ where: { id } }),
    db.department.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true }, take: 200 }),
  ]);
  if (!c) notFound();
  return (
    <section className="mx-auto max-w-xl px-4 py-10">
      <Link href="/dashboard/admin/academics/courses" className="text-sm text-brand underline">← Courses</Link>
      <h1 className="mt-2 text-2xl font-semibold text-brand">Edit course</h1>
      <div className="mt-6 rounded border border-line p-4">
        <ActionForm action={updateCourseAction} submit="Save changes" hidden={{ id: c.id }}
          fields={[
            { name: "code", label: "Code", defaultValue: c.code },
            { name: "name", label: "Name", defaultValue: c.name },
            { name: "departmentId", label: "Department", type: "select", defaultValue: c.departmentId, options: depts.map((d) => ({ value: d.id, label: d.name })) },
            { name: "semesters", label: "Number of semesters", type: "number", defaultValue: String(c.semesters) },
          ]} />
      </div>
      <div className="mt-6 rounded border border-red-200 p-4">
        <h2 className="mb-1 font-semibold text-red-800">Delete</h2>
        <p className="mb-3 text-xs text-muted">Only possible when the course has no subjects or enrolments.</p>
        <ActionForm action={deleteCourseAction} submit="Delete course" hidden={{ id: c.id }}
          fields={[{ name: "confirm", label: "I understand this cannot be undone", type: "checkbox" }]} />
      </div>
    </section>
  );
}
