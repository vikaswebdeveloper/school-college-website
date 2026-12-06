import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { deleteDepartmentAction, updateDepartmentAction } from "../../actions";

export default async function EditDepartment({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const d = await db.department.findUnique({ where: { id } });
  if (!d) notFound();
  return (
    <section className="mx-auto max-w-xl px-4 py-10">
      <Link href="/dashboard/admin/academics/departments" className="text-sm text-brand underline">← Departments</Link>
      <h1 className="mt-2 text-2xl font-semibold text-brand">Edit department</h1>
      <div className="mt-6 rounded border border-line p-4">
        <ActionForm action={updateDepartmentAction} submit="Save changes" hidden={{ id: d.id }}
          fields={[{ name: "code", label: "Code", defaultValue: d.code }, { name: "name", label: "Name", defaultValue: d.name }]} />
      </div>
      <div className="mt-6 rounded border border-red-200 p-4">
        <h2 className="mb-1 font-semibold text-red-800">Delete</h2>
        <p className="mb-3 text-xs text-muted">Only possible when the department has no courses.</p>
        <ActionForm action={deleteDepartmentAction} submit="Delete department" hidden={{ id: d.id }}
          fields={[{ name: "confirm", label: "I understand this cannot be undone", type: "checkbox" }]} />
      </div>
    </section>
  );
}
