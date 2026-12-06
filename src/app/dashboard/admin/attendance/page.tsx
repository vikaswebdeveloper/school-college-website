import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { attendanceCsvHeaders, isLow, monthKey, pct } from "@/lib/attendance";
import { importAttendanceAdminAction } from "./actions";

export default async function AdminAttendance() {
  await requireRole("ADMIN");
  const rows = await db.attendanceRecord.findMany({
    orderBy: { updatedAt: "desc" },
    include: { student: { select: { name: true, email: true } }, subject: { select: { code: true } } },
    take: 100,
  });
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-semibold text-brand">Attendance records</h1>
        <p className="text-sm text-muted">Latest 100 entries. Faculty enter their own subjects; admins can import for any subject.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full rounded border border-line text-left text-sm">
            <thead className="bg-surface text-muted">
              <tr><th className="p-3">Student</th><th className="p-3">Subject</th><th className="p-3">Month</th><th className="p-3">Attended</th><th className="p-3">%</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={5} className="p-4 text-muted">No attendance recorded yet.</td></tr>}
              {rows.map((r) => {
                const p = pct(r.attended, r.held);
                return (
                  <tr key={r.id} className="border-t border-line">
                    <td className="p-3">{r.student.name}<span className="block text-xs text-muted">{r.student.email}</span></td>
                    <td className="p-3 font-mono">{r.subject.code}</td>
                    <td className="p-3">{monthKey(r.month)}</td>
                    <td className="p-3">{r.attended}/{r.held}</td>
                    <td className={`p-3 ${isLow(p) ? "font-medium text-red-700" : ""}`}>{p ?? "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="h-fit rounded border border-line p-4">
        <h2 className="mb-1 font-semibold">Bulk import (CSV)</h2>
        <p className="mb-3 text-xs text-muted">
          First line must be exactly: <code>{attendanceCsvHeaders.join(",")}</code>. Month is YYYY-MM. If any row is wrong, nothing is saved.
        </p>
        <ActionForm action={importAttendanceAdminAction} submit="Import" fields={[{ name: "csv", label: "CSV data", type: "textarea" }]} />
      </div>
    </section>
  );
}
