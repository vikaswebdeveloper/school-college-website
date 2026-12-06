import ActionForm from "@/components/ActionForm";
import { requireRole } from "@/lib/auth/session";
import { resultCsvHeaders } from "@/lib/results";
import { importResultsAction } from "./actions";

export default async function ResultsEntry() {
  const me = await requireRole("ADMIN", "FACULTY");
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl">Upload results</h1>
      <p className="mt-2 text-sm text-muted">
        Marks are entered after offline evaluation. {me.role === "FACULTY" ? "You can upload only for subjects you teach. " : ""}
        Students see their own marks in their portal. If any row is wrong, nothing is saved.
      </p>
      <p className="mt-3 text-sm">First line must be exactly: <code className="rounded bg-surface px-1">{resultCsvHeaders.join(",")}</code></p>
      <div className="mt-4 rounded border border-line p-4">
        <ActionForm action={importResultsAction} submit="Import" fields={[{ name: "csv", label: "CSV data", type: "textarea", hint: "Example row: student001@college.edu,BCA-101,2026,72,100" }]} />
      </div>
    </section>
  );
}
