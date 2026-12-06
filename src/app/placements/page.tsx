import type { Metadata } from "next";
import { db } from "@/lib/db";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
export const metadata: Metadata = { title: "Placements" };

export default async function PlacementsPage() {
  const rows = await db.placementRecord.findMany({ orderBy: [{ year: "desc" }, { hired: "desc" }], take: 500 });
  const latest = rows[0]?.year;
  const current = rows.filter((r) => r.year === latest);
  const totalHired = current.reduce((n, r) => n + r.hired, 0);
  const best = current.reduce((m, r) => Math.max(m, Number(r.topPackage)), 0);
  const name = (c: string) => c.replace(/ \(demo\)$/, "");
  return (
    <>
      <PageHeader title="Placements" lead="Recruiters, offers and outcomes for our graduates." crumbs={[{ label: "Placements" }]} />
      <Section>
        {rows.length === 0 ? <p className="text-muted">No placement records yet.</p> : (
          <>
            <dl className="grid gap-4 sm:grid-cols-3">
              {[
                [String(totalHired), `Students placed in ${latest}`],
                [`${best.toFixed(1)} LPA`, "Highest package"],
                [String(current.length), "Recruiting companies"],
              ].map(([n, l]) => (
                <div key={l} className="rounded-xl bg-brand p-6 text-white">
                  <dd className="font-serif text-4xl font-semibold">{n}</dd>
                  <dt className="mt-1 text-sm text-white/80">{l}</dt>
                </div>
              ))}
            </dl>
            <h2 className="mt-12">Recruiters by year</h2>
            <div className="mt-5 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <thead className="bg-surface text-muted">
                  <tr><th className="p-3">Company</th><th className="p-3">Year</th><th className="p-3">Hired</th><th className="p-3">Top package (LPA)</th><th className="p-3">Roles</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="p-3 font-medium">{name(r.company)}</td>
                      <td className="p-3">{r.year}</td>
                      <td className="p-3">{r.hired}</td>
                      <td className="p-3">{Number(r.topPackage).toFixed(2)}</td>
                      <td className="p-3 text-muted">{r.roles}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Section>
    </>
  );
}
