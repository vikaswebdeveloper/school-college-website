import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import ExternalLink from "@/components/ExternalLink";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { isAssigned } from "@/lib/coursework-access";
import { fmtDateTime } from "@/lib/format";
import { gradeSubmissionAction } from "../../actions";

export default async function FacultyAssignment({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("FACULTY");
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const a = await db.assignment.findUnique({
    where: { id },
    include: {
      subject: { select: { code: true, name: true } },
      submissions: { include: { student: { select: { name: true, email: true } } }, orderBy: { submittedAt: "asc" }, take: 500 },
    },
  });
  // 404 unless this faculty member teaches the subject (no existence leak).
  if (!a || !(await isAssigned(me.id, a.subjectId))) notFound();
  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/dashboard/faculty/assignments" className="text-sm text-brand underline">← Assignments</Link>
      <h1 className="mt-2 text-2xl font-semibold text-brand">{a.title}</h1>
      <p className="text-sm text-muted">{a.subject.code} {a.subject.name} · Due {fmtDateTime(a.dueAt)} · {a.maxMarks} marks</p>
      <p className="mt-3 whitespace-pre-line text-sm">{a.instructions}</p>
      <h2 className="mt-8 font-semibold">Submissions ({a.submissions.length})</h2>
      <ul className="mt-3 space-y-4">
        {a.submissions.length === 0 && <li className="text-sm text-muted">No submissions yet.</li>}
        {a.submissions.map((s) => (
          <li key={s.id} className="rounded border border-line p-4 text-sm">
            <p className="font-medium">
              {s.student.name} <span className="font-normal text-muted">· {s.student.email} · {fmtDateTime(s.submittedAt)}</span>
            </p>
            {s.text && <p className="mt-2 whitespace-pre-line">{s.text}</p>}
            {s.url && <p className="mt-2"><ExternalLink href={s.url}>{s.url}</ExternalLink></p>}
            <div className="mt-3 border-t border-line pt-3">
              <p className="mb-2 text-xs text-muted">{s.gradedAt ? `Graded: ${s.marks}/${a.maxMarks}` : "Not graded yet"}</p>
              <ActionForm
                action={gradeSubmissionAction}
                submit="Save grade"
                hidden={{ submissionId: s.id }}
                fields={[
                  { name: "marks", label: `Marks (max ${a.maxMarks})`, type: "number", defaultValue: s.marks != null ? String(s.marks) : "" },
                  { name: "feedback", label: "Feedback", type: "textarea", required: false, defaultValue: s.feedback ?? "" },
                ]}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
