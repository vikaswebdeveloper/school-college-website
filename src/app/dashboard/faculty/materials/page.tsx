import ActionForm from "@/components/ActionForm";
import ExternalLink from "@/components/ExternalLink";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { fmtDateTime } from "@/lib/format";
import { createMaterialAction, deleteMaterialAction } from "../actions";

export default async function FacultyMaterials() {
  const me = await requireRole("FACULTY");
  const mine = await db.subjectAssignment.findMany({
    where: { userId: me.id },
    include: { subject: { select: { id: true, code: true, name: true } } },
    take: 100,
  });
  const rows = await db.material.findMany({
    where: { subjectId: { in: mine.map((m) => m.subjectId) } },
    include: { subject: { select: { code: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl font-semibold text-brand">Study Materials</h1>
        <ul className="mt-4 divide-y divide-line rounded border border-line text-sm">
          {rows.length === 0 && <li className="p-4 text-muted">Nothing posted yet.</li>}
          {rows.map((m) => (
            <li key={m.id} className="flex items-start justify-between gap-3 p-4">
              <div>
                <p className="font-medium">{m.title} <span className="font-mono text-xs text-muted">{m.subject.code}</span></p>
                {m.description && <p className="mt-1 whitespace-pre-line text-muted">{m.description}</p>}
                {m.url && <p className="mt-1"><ExternalLink href={m.url}>{m.url}</ExternalLink></p>}
                <p className="mt-1 text-xs text-muted">{fmtDateTime(m.createdAt)}</p>
              </div>
              <form action={deleteMaterialAction}>
                <input type="hidden" name="id" value={m.id} />
                <button className="rounded border border-line px-3 py-1 text-xs hover:bg-surface">Delete</button>
              </form>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded border border-line p-4">
        <h2 className="mb-3 font-semibold">Post material</h2>
        {mine.length === 0 ? (
          <p className="text-sm text-muted">You have no assigned subjects yet.</p>
        ) : (
          <ActionForm
            action={createMaterialAction}
            submit="Post"
            fields={[
              { name: "subjectId", label: "Subject", type: "select", options: mine.map((m) => ({ value: m.subject.id, label: `${m.subject.code} - ${m.subject.name}` })) },
              { name: "title", label: "Title" },
              { name: "description", label: "Notes", type: "textarea", required: false },
              { name: "url", label: "Link", required: false, hint: "Must start with https://. Add notes, a link, or both." },
            ]}
          />
        )}
      </div>
    </section>
  );
}
