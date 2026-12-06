import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { fmtDateTime } from "@/lib/format";
import { createAssignmentAction, deleteAssignmentAction } from "../actions";

export default async function FacultyAssignments() {
  const me = await requireRole("FACULTY");
  const mine = await db.subjectAssignment.findMany({
    where: { userId: me.id },
    include: { subject: { select: { id: true, code: true, name: true } } },
    take: 100,
  });
  const rows = await db.assignment.findMany({
    where: { subjectId: { in: mine.map((m) => m.subjectId) } },
    include: { subject: { select: { code: true } }, _count: { select: { submissions: true } } },
    orderBy: { dueAt: "desc" },
    take: 200,
  });
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-semibold text-brand">Assignments</h1>
        <ul className="mt-4 divide-y divide-line rounded border border-line text-sm">
          {rows.length === 0 && <li className="p-4 text-muted">No assignments yet.</li>}
          {rows.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 p-4">
              <div>
                <p className="font-medium">
                  <Link className="text-brand underline" href={`/dashboard/faculty/assignments/${a.id}`}>{a.title}</Link>{" "}
                  <span className="font-mono text-xs text-muted">{a.subject.code}</span>
                </p>
                <p className="text-xs text-muted">Due {fmtDateTime(a.dueAt)} · {a.maxMarks} marks · {a._count.submissions} submissions</p>
              </div>
              {a._count.submissions === 0 && (
                <form action={deleteAssignmentAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <button className="rounded border border-line px-3 py-1 text-xs hover:bg-surface">Delete</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded border border-line p-4">
        <h2 className="mb-3 font-semibold">New assignment</h2>
        {mine.length === 0 ? (
          <p className="text-sm text-muted">You have no assigned subjects yet.</p>
        ) : (
          <ActionForm
            action={createAssignmentAction}
            submit="Post assignment"
            fields={[
              { name: "subjectId", label: "Subject", type: "select", options: mine.map((m) => ({ value: m.subject.id, label: `${m.subject.code} - ${m.subject.name}` })) },
              { name: "title", label: "Title" },
              { name: "instructions", label: "Instructions", type: "textarea" },
              { name: "dueAt", label: "Due (UTC)", type: "datetime-local" },
              { name: "maxMarks", label: "Maximum marks", type: "number" },
            ]}
          />
        )}
      </div>
    </section>
  );
}
