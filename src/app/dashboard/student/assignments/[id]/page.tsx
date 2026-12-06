import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import ExternalLink from "@/components/ExternalLink";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { studentCanAccess } from "@/lib/coursework-access";
import { fmtDateTime, isPast } from "@/lib/format";
import { submitAssignmentAction } from "../../actions";

export default async function StudentAssignment({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("STUDENT");
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const a = await db.assignment.findUnique({
    where: { id },
    include: { subject: { select: { code: true, name: true, courseId: true, semester: true } } },
  });
  // 404 for both "does not exist" and "not yours": no existence leak.
  if (!a || !(await studentCanAccess(me.id, a.subject))) notFound();
  // Scoped to the session user: can only ever read their OWN submission.
  const mine = await db.submission.findUnique({ where: { assignmentId_studentId: { assignmentId: a.id, studentId: me.id } } });
  const open = !isPast(a.dueAt) && !mine?.gradedAt;
  return (
    <section className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/dashboard/student/assignments" className="text-sm text-brand underline">← Assignments</Link>
      <h1 className="mt-2 text-2xl font-semibold text-brand">{a.title}</h1>
      <p className="text-sm text-muted">{a.subject.code} {a.subject.name} · Due {fmtDateTime(a.dueAt)} · {a.maxMarks} marks</p>
      <p className="mt-3 whitespace-pre-line text-sm">{a.instructions}</p>

      {mine?.gradedAt && (
        <div role="status" className="mt-6 rounded border-l-4 border-accent bg-surface p-4 text-sm">
          <p className="font-medium">Graded: {mine.marks}/{a.maxMarks}</p>
          {mine.feedback && <p className="mt-1 whitespace-pre-line">{mine.feedback}</p>}
        </div>
      )}
      {mine && (
        <div className="mt-6 rounded border border-line p-4 text-sm">
          <p className="text-xs text-muted">Your submission · {fmtDateTime(mine.submittedAt)}</p>
          {mine.text && <p className="mt-1 whitespace-pre-line">{mine.text}</p>}
          {mine.url && <p className="mt-1"><ExternalLink href={mine.url}>{mine.url}</ExternalLink></p>}
        </div>
      )}
      <div className="mt-6">
        {open ? (
          <div className="rounded border border-line p-4">
            <h2 className="mb-3 font-semibold">{mine ? "Update your submission" : "Submit"}</h2>
            <ActionForm
              action={submitAssignmentAction}
              submit={mine ? "Update" : "Submit"}
              hidden={{ assignmentId: a.id }}
              fields={[
                { name: "text", label: "Your answer", type: "textarea", required: false, defaultValue: mine?.text ?? "" },
                { name: "url", label: "Link", required: false, hint: "Must start with https://. Write an answer, add a link, or both.", defaultValue: mine?.url ?? "" },
              ]}
            />
          </div>
        ) : (
          <p className="text-sm text-muted">{mine?.gradedAt ? "This submission is graded and locked." : "Submissions are closed."}</p>
        )}
      </div>
    </section>
  );
}
