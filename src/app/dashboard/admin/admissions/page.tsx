import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { admissionCsvHeaders, admissionStatuses, programName, programs, statusLabel } from "@/lib/admissions";
import { createAdmissionRecordAction, importAdmissionRecordsAction, publishMeritListAction } from "./actions";

export default async function AdmissionRecordsPage() {
  await requireRole("ADMIN");
  const [rows, pending] = await Promise.all([
    db.admissionRecord.findMany({ orderBy: { createdAt: "desc" }, take: 300 }),
    db.admissionRecord.count({ where: { status: { in: ["SELECTED", "ADMITTED"] }, meritPublishedAt: null } }),
  ]);
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-brand">Admission Records</h1>
          <p className="text-sm text-muted">Admission is handled offline. Enter the outcome here so it is on record.</p>
        </div>
        <form action={publishMeritListAction}>
          <button disabled={pending === 0} className="rounded bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            Publish merit list ({pending} unpublished)
          </button>
        </form>
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-3">
        <div className="overflow-x-auto md:col-span-2">
          <table className="w-full rounded border border-line text-left text-sm">
            <thead className="bg-surface text-muted">
              <tr><th className="p-3">Reference</th><th className="p-3">Name</th><th className="p-3">Programme</th><th className="p-3">Status</th><th className="p-3">Rank</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={5} className="p-4 text-muted">No records yet.</td></tr>}
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="p-3 font-mono"><Link className="text-brand underline" href={`/dashboard/admin/admissions/${r.id}`}>{r.reference}</Link></td>
                  <td className="p-3">{r.fullName}</td>
                  <td className="p-3">{programName(r.program)}</td>
                  <td className="p-3">{statusLabel.get(r.status)}{r.meritPublishedAt ? " (published)" : ""}</td>
                  <td className="p-3">{r.meritRank ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-6">
          <div className="rounded border border-line p-4">
            <h2 className="mb-3 font-semibold">Add a record</h2>
            <ActionForm
              action={createAdmissionRecordAction}
              submit="Add record"
              fields={[
                { name: "reference", label: "Application number" },
                { name: "fullName", label: "Full name" },
                { name: "email", label: "Email", type: "email", required: false, hint: "If set, the student sees this record after logging in with the same email." },
                { name: "phone", label: "Phone", type: "tel", required: false },
                { name: "program", label: "Programme", type: "select", options: programs.map((p) => ({ value: p.code, label: p.name })) },
                { name: "status", label: "Status", type: "select", defaultValue: "APPLIED", options: admissionStatuses.map((s) => ({ value: s, label: statusLabel.get(s) ?? s })) },
                { name: "meritRank", label: "Merit rank", type: "number", required: false },
                { name: "remarks", label: "Remarks", required: false },
              ]}
            />
          </div>
          <div className="rounded border border-line p-4">
            <h2 className="mb-1 font-semibold">Import from CSV</h2>
            <p className="mb-3 text-xs text-muted">
              Paste rows below. First line must be exactly: <code className="break-all">{admissionCsvHeaders.join(",")}</code>. No quotes or commas inside values. Existing references are updated. If any row is wrong, nothing is imported.
            </p>
            <ActionForm action={importAdmissionRecordsAction} submit="Import" fields={[{ name: "csv", label: "CSV data", type: "textarea" }]} />
          </div>
        </div>
      </div>
    </section>
  );
}
