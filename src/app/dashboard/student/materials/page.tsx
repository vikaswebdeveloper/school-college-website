import ExternalLink from "@/components/ExternalLink";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { fmtDateTime } from "@/lib/format";

export default async function StudentMaterials() {
  const me = await requireRole("STUDENT");
  const enr = await db.enrolment.findMany({ where: { userId: me.id, status: "ACTIVE" }, select: { courseId: true, semester: true } });
  // Only subjects of courses the student is actively in, up to their current semester.
  const rows =
    enr.length === 0
      ? []
      : await db.material.findMany({
          where: { subject: { OR: enr.map((e) => ({ courseId: e.courseId, semester: { lte: e.semester } })) } },
          include: { subject: { select: { code: true, name: true } }, author: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 200,
        });
  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-brand">Study Materials</h1>
      <ul className="mt-6 divide-y divide-line rounded border border-line text-sm">
        {rows.length === 0 && <li className="p-4 text-muted">No study materials for your subjects yet.</li>}
        {rows.map((m) => (
          <li key={m.id} className="p-4">
            <p className="font-medium">
              {m.title} <span className="font-mono text-xs text-muted">{m.subject.code} {m.subject.name}</span>
            </p>
            {m.description && <p className="mt-1 whitespace-pre-line text-muted">{m.description}</p>}
            {m.url && <p className="mt-1"><ExternalLink href={m.url}>{m.url}</ExternalLink></p>}
            <p className="mt-1 text-xs text-muted">{m.author.name} · {fmtDateTime(m.createdAt)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
