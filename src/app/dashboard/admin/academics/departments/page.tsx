import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { createDepartmentAction } from "../actions";

export default async function DepartmentsPage() {
  await requireRole("ADMIN");
  const rows = await db.department.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { courses: true } } }, take: 200 });
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-semibold text-brand">Departments</h1>
        <ul className="mt-4 divide-y divide-line rounded border border-line text-sm">
          {rows.length === 0 && <li className="p-4 text-muted">No departments yet.</li>}
          {rows.map((d) => (
            <li key={d.id} className="flex justify-between p-3">
              <span><span className="font-mono text-muted">{d.code}</span> {d.name}</span>
              <span className="text-muted">{d._count.courses} courses · <Link className="text-brand underline" href={`/dashboard/admin/academics/departments/${d.id}`}>Edit</Link></span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded border border-line p-4">
        <h2 className="mb-3 font-semibold">Add department</h2>
        <ActionForm action={createDepartmentAction} submit="Create" fields={[{ name: "code", label: "Code" }, { name: "name", label: "Name" }]} />
      </div>
    </section>
  );
}
