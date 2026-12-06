import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { admissionStatuses, programs, statusLabel } from "@/lib/admissions";
import { deleteAdmissionRecordAction, updateAdmissionRecordAction } from "../actions";

export default async function EditAdmissionRecord({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const r = await db.admissionRecord.findUnique({ where: { id } });
  if (!r) notFound();
  return (
    <section className="mx-auto max-w-xl px-4 py-10">
      <Link href="/dashboard/admin/admissions" className="text-sm text-brand underline">← Admission records</Link>
      <h1 className="mt-2 text-2xl font-semibold text-brand">Edit record {r.reference}</h1>
      <div className="mt-6 rounded border border-line p-4">
        <ActionForm
          action={updateAdmissionRecordAction}
          submit="Save changes"
          hidden={{ id: r.id }}
          fields={[
            { name: "reference", label: "Application number", defaultValue: r.reference },
            { name: "fullName", label: "Full name", defaultValue: r.fullName },
            { name: "email", label: "Email", type: "email", required: false, defaultValue: r.email ?? "" },
            { name: "phone", label: "Phone", type: "tel", required: false, defaultValue: r.phone ?? "" },
            { name: "program", label: "Programme", type: "select", defaultValue: r.program, options: programs.map((p) => ({ value: p.code, label: p.name })) },
            { name: "status", label: "Status", type: "select", defaultValue: r.status, options: admissionStatuses.map((s) => ({ value: s, label: statusLabel.get(s) ?? s })) },
            { name: "meritRank", label: "Merit rank", type: "number", required: false, defaultValue: r.meritRank != null ? String(r.meritRank) : "" },
            { name: "remarks", label: "Remarks", required: false, defaultValue: r.remarks ?? "" },
          ]}
        />
      </div>
      <div className="mt-6 rounded border border-red-200 p-4">
        <h2 className="mb-3 font-semibold text-red-800">Delete</h2>
        <ActionForm
          action={deleteAdmissionRecordAction}
          submit="Delete record"
          hidden={{ id: r.id }}
          fields={[{ name: "confirm", label: "I understand this cannot be undone", type: "checkbox" }]}
        />
      </div>
    </section>
  );
}
