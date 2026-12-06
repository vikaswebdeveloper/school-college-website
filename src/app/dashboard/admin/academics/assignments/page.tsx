import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { assignFacultyAction, unassignFacultyAction } from "../actions";

export default async function AssignmentsPage() {
  await requireRole("ADMIN");
  const [rows, subjects] = await Promise.all([
    db.subjectAssignment.findMany({
      include: { user: { select: { name: true, email: true } }, subject: { select: { code: true, name: true } } },
      orderBy: { subjectId: "asc" },
      take: 300,
    }),
    db.subject.findMany({ orderBy: { code: "asc" }, select: { id: true, code: true, name: true }, take: 300 }),
  ]);
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-semibold text-brand">Faculty assignments</h1>
        <ul className="mt-4 divide-y divide-line rounded border border-line text-sm">
          {rows.length === 0 && <li className="p-3 text-muted">No assignments yet.</li>}
          {rows.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 p-3">
              <span>
                {a.subject.code} {a.subject.name}
                <span className="block text-xs text-muted">{a.user.name} · {a.user.email}</span>
              </span>
              <form action={unassignFacultyAction}>
                <input type="hidden" name="id" value={a.id} />
                <button className="rounded border border-line px-3 py-1 text-xs hover:bg-surface">Remove</button>
              </form>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded border border-line p-4">
        <h2 className="mb-3 font-semibold">Assign faculty</h2>
        {subjects.length === 0 ? <p className="text-sm text-muted">Create a subject first.</p> : (
          <ActionForm
            action={assignFacultyAction}
            submit="Assign"
            fields={[
              { name: "email", label: "Faculty email", type: "email" },
              { name: "subjectId", label: "Subject", type: "select", options: subjects.map((s) => ({ value: s.id, label: `${s.code} - ${s.name}` })) },
            ]}
          />
        )}
      </div>
    </section>
  );
}
