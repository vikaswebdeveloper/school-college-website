import type { Metadata } from "next";
import { db } from "@/lib/db";
import { programName } from "@/lib/admissions";

// Cached; refreshed at most every 5 minutes.
export const revalidate = 300;

export const metadata: Metadata = { title: "Admission Merit List" };

export default async function MeritListPage() {
  // Privacy: only the application number and rank are shown, never a name, email or phone.
  const rows = await db.admissionRecord.findMany({
    where: { status: { in: ["SELECTED", "ADMITTED"] }, meritPublishedAt: { not: null } },
    select: { reference: true, program: true, meritRank: true },
    orderBy: [{ program: "asc" }, { meritRank: { sort: "asc", nulls: "last" } }, { reference: "asc" }],
    take: 2000,
  });
  const byProgram = new Map<string, { reference: string; meritRank: number | null }[]>();
  for (const r of rows) byProgram.set(r.program, [...(byProgram.get(r.program) ?? []), r]);

  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-semibold text-brand">Admission Merit List</h1>
      <p className="mt-2 text-sm text-muted">Selected candidates are listed by application number. Admission is processed at the admissions office.</p>
      {byProgram.size === 0 ? (
        <p role="note" className="mt-6 rounded border-l-4 border-accent bg-surface p-4 text-sm">No merit list has been published yet.</p>
      ) : (
        [...byProgram].map(([code, list]) => (
          <div key={code} className="mt-8">
            <h2 className="font-semibold">{programName(code)}</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {list.map((r) => (
                <li key={r.reference} className="rounded border border-line px-3 py-2 font-mono text-sm">
                  {r.meritRank != null && <span className="mr-2 text-muted">#{r.meritRank}</span>}
                  {r.reference}
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
