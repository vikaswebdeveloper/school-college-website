import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { ATTENDANCE_THRESHOLD, isLow, monthKey, pct, summarise } from "@/lib/attendance";

export default async function StudentAttendance() {
  const me = await requireRole("STUDENT");
  // Scoped to the logged-in student only.
  const records = await db.attendanceRecord.findMany({
    where: { studentId: me.id },
    include: { subject: { select: { code: true, name: true } } },
    orderBy: { month: "desc" },
    take: 500,
  });
  const names = new Map(records.map((r) => [r.subjectId, r.subject]));
  const totals = summarise(records);

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-brand">My Attendance</h1>
      <p className="mt-1 text-sm text-muted">
        Attendance is taken in class and recorded here by your faculty for reference. Minimum required: {ATTENDANCE_THRESHOLD}%.
        If something looks wrong, speak to your subject teacher.
      </p>
      {totals.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No attendance has been recorded for you yet.</p>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-line rounded border border-line text-sm">
            {totals.map((t) => (
              <li key={t.subjectId} className="flex items-center justify-between gap-3 p-4">
                <span>
                  <span className="font-mono text-muted">{names.get(t.subjectId)?.code}</span> {names.get(t.subjectId)?.name}
                  <span className="block text-xs text-muted">{t.attended} of {t.held} classes</span>
                </span>
                <span className={`rounded border px-2 py-1 text-xs ${isLow(t.percent) ? "border-red-300 bg-red-50 text-red-800" : "border-line"}`}>
                  {t.percent}%{isLow(t.percent) ? " · below minimum" : ""}
                </span>
              </li>
            ))}
          </ul>
          <h2 className="mt-8 font-semibold">Month by month</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full rounded border border-line text-left text-sm">
              <thead className="bg-surface text-muted"><tr><th className="p-3">Month</th><th className="p-3">Subject</th><th className="p-3">Attended</th><th className="p-3">%</th></tr></thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-t border-line">
                    <td className="p-3">{monthKey(r.month)}</td>
                    <td className="p-3 font-mono">{r.subject.code}</td>
                    <td className="p-3">{r.attended}/{r.held}</td>
                    <td className="p-3">{pct(r.attended, r.held) ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
