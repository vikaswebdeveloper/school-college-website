import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { gradeFor, isPass, percent } from "@/lib/results";

export default async function StudentResults() {
  const me = await requireRole("STUDENT");
  // Scoped to the logged-in student only.
  const rows = await db.examResult.findMany({
    where: { studentId: me.id },
    include: { subject: { select: { code: true, name: true } } },
    orderBy: [{ year: "desc" }, { semester: "asc" }, { subject: { code: "asc" } }],
    take: 300,
  });
  const byYear = new Map<number, typeof rows>();
  for (const r of rows) byYear.set(r.year, [...(byYear.get(r.year) ?? []), r]);
  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl">My Results</h1>
      <p className="mt-1 text-sm text-muted">Marks are entered after offline evaluation. For corrections or revaluation, visit the examination office.</p>
      {rows.length === 0 ? <p className="mt-6 text-sm text-muted">No results have been published for you yet.</p> : [...byYear].map(([year, list]) => {
        const total = list.reduce((n, r) => n + r.marks, 0);
        const max = list.reduce((n, r) => n + r.maxMarks, 0);
        const p = percent(total, max);
        return (
          <div key={year} className="mt-8">
            <h2 className="!text-xl">Examinations {year}</h2>
            <div className="mt-3 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <thead className="bg-surface text-muted"><tr><th className="p-3">Subject</th><th className="p-3">Sem</th><th className="p-3">Marks</th><th className="p-3">%</th><th className="p-3">Grade</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {list.map((r) => {
                    const rp = percent(r.marks, r.maxMarks);
                    return (
                      <tr key={r.id}>
                        <td className="p-3"><span className="font-mono text-xs text-muted">{r.subject.code}</span> {r.subject.name}</td>
                        <td className="p-3">{r.semester}</td>
                        <td className="p-3">{r.marks}/{r.maxMarks}</td>
                        <td className="p-3">{rp}</td>
                        <td className={`p-3 font-medium ${isPass(rp) ? "" : "text-red-700"}`}>{gradeFor(rp)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-cream font-medium"><tr><td className="p-3" colSpan={2}>Total</td><td className="p-3">{total}/{max}</td><td className="p-3">{p}</td><td className="p-3">{gradeFor(p)}</td></tr></tfoot>
              </table>
            </div>
          </div>
        );
      })}
    </section>
  );
}
