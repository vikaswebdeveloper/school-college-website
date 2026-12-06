import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { programName } from "@/lib/admissions";
import { resolveEnquiryAction } from "../actions";

export default async function EnquiriesPage() {
  await requireRole("ADMIN");
  const rows = await db.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-brand">Enquiries and messages</h1>
      <ul className="mt-6 space-y-3">
        {rows.length === 0 && <li className="text-sm text-muted">Nothing yet.</li>}
        {rows.map((e) => (
          <li key={e.id} className="rounded border border-line p-4 text-sm">
            <p className="font-medium">
              {e.name} <span className="font-normal text-muted">· {e.email}{e.phone ? ` · ${e.phone}` : ""}</span>
            </p>
            <p className="text-xs text-muted">{e.createdAt.toISOString().slice(0, 16).replace("T", " ")} · {e.source === "CONTACT" ? `Contact form: ${e.subject ?? ""}` : programName(e.program)} · {e.status}</p>
            <p className="mt-2 whitespace-pre-line">{e.message}</p>
            {e.status === "NEW" && (
              <form action={resolveEnquiryAction} className="mt-3">
                <input type="hidden" name="id" value={e.id} />
                <button className="rounded border border-line px-3 py-1.5 text-xs hover:bg-surface">Mark resolved</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
