import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { programName, statusLabel } from "@/lib/admissions";

export default async function StudentAdmission() {
  const me = await requireRole("STUDENT");
  // Matched on the logged-in account's own (verified) email only.
  const rows = await db.admissionRecord.findMany({
    where: { email: me.email.toLowerCase() },
    select: { reference: true, program: true, status: true, meritRank: true, remarks: true },
    take: 10,
  });
  return (
    <section className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-brand">My Admission Record</h1>
      <p className="mt-1 text-sm text-muted">Admission is handled at the admissions office. This is the record they entered, for your reference.</p>
      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No admission record is linked to your email. If you were admitted, ask the admissions office to add your email to your record.</p>
      ) : (
        rows.map((r) => (
          <dl key={r.reference} className="mt-6 divide-y divide-line rounded border border-line text-sm">
            {[
              ["Application number", r.reference],
              ["Programme", programName(r.program)],
              ["Status", statusLabel.get(r.status) ?? r.status],
              ["Merit rank", r.meritRank != null ? String(r.meritRank) : "-"],
              ...(r.remarks ? [["Remarks", r.remarks]] : []),
            ].map(([k, v]) => (
              <div key={k} className="grid gap-1 p-4 sm:grid-cols-3">
                <dt className="text-muted">{k}</dt>
                <dd className="sm:col-span-2">{v}</dd>
              </div>
            ))}
          </dl>
        ))
      )}
    </section>
  );
}
