import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { deleteSubjectAction, updateSubjectAction } from "../../actions";

export default async function EditSubject({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const s = await db.subject.findUnique({ where: { id }, include: { course: { select: { code: true, name: true } } } });
  if (!s) notFound();
  return (
    <section className="mx-auto max-w-xl px-4 py-10">
      <Link href="/dashboard/admin/academics/subjects" className="text-sm text-brand underline">← Subjects</Link>
      <h1 className="mt-2 text-2xl font-semibold text-brand">Edit subject</h1>
      <p className="text-sm text-muted">Course: {s.course.code} - {s.course.name} (cannot be changed)</p>
      <div className="mt-6 rounded border border-line p-4">
        <ActionForm action={updateSubjectAction} submit="Save changes" hidden={{ id: s.id }}
          fields={[
            { name: "code", label: "Code", defaultValue: s.code },
            { name: "name", label: "Name", defaultValue: s.name },
            { name: "semester", label: "Semester", type: "number", defaultValue: String(s.semester) },
            { name: "credits", label: "Credits", type: "number", defaultValue: String(s.credits) },
          ]} />
      </div>
      <div className="mt-6 rounded border border-red-200 p-4">
        <h2 className="mb-1 font-semibold text-red-800">Delete</h2>
        <p className="mb-3 text-xs text-muted">Only possible when no faculty, materials or assignments are linked to it.</p>
        <ActionForm action={deleteSubjectAction} submit="Delete subject" hidden={{ id: s.id }}
          fields={[{ name: "confirm", label: "I understand this cannot be undone", type: "checkbox" }]} />
      </div>
    </section>
  );
}
