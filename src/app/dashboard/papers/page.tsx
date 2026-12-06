import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { removePaperFileAction, uploadPaperAction } from "./actions";

export default async function PapersPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const me = await requireRole("ADMIN", "FACULTY");
  const { subject } = await searchParams;
  const scope = me.role === "ADMIN" ? {} : { assignments: { some: { userId: me.id } } };
  const subjects = await db.subject.findMany({
    where: scope,
    select: { id: true, code: true, name: true, course: { select: { code: true } } },
    orderBy: [{ course: { code: "asc" } }, { code: "asc" }],
    take: 400,
  });
  const allowed = new Set(subjects.map((s) => s.id));
  const picked = subject && allowed.has(subject) ? subject : undefined;
  const papers = picked
    ? await db.questionPaper.findMany({ where: { subjectId: picked }, orderBy: [{ year: "desc" }, { exam: "asc" }], take: 100 })
    : [];
  const year = new Date().getUTCFullYear();
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl">Question papers (PYQ)</h1>
        <form className="mt-4 flex items-end gap-3">
          <div className="grow">
            <label htmlFor="subject" className="text-sm font-medium">Subject</label>
            <select id="subject" name="subject" defaultValue={picked ?? ""} className="mt-1 w-full rounded border border-line px-3 py-2">
              <option value="" disabled>Select a subject</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.course.code} / {s.code} - {s.name}</option>)}
            </select>
          </div>
          <button className="rounded border border-line px-4 py-2 hover:bg-surface">Show</button>
        </form>
        {picked && (
          <ul className="mt-6 divide-y divide-line rounded border border-line text-sm">
            {papers.length === 0 && <li className="p-4 text-muted">No papers yet. Upload the first one.</li>}
            {papers.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 p-4">
                <span>
                  <span className="font-medium">{p.year}</span> - {p.exam}{" "}
                  <span className={p.fileKey ? "text-green-800" : "text-muted"}>{p.fileKey ? "(file attached)" : "(no file yet)"}</span>
                </span>
                {p.fileKey && (
                  <form action={removePaperFileAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="rounded border border-line px-3 py-1 text-xs hover:bg-surface">Remove file</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="rounded border border-line p-4">
        <h2 className="mb-3 !text-lg">Upload a paper</h2>
        {subjects.length === 0 ? (
          <p className="text-sm text-muted">You have no assigned subjects yet.</p>
        ) : (
          <ActionForm
            action={uploadPaperAction}
            submit="Upload"
            fields={[
              { name: "subjectId", label: "Subject", type: "select", defaultValue: picked, options: subjects.map((s) => ({ value: s.id, label: `${s.code} - ${s.name}` })) },
              { name: "year", label: "Exam year", type: "number", defaultValue: String(year - 1) },
              { name: "exam", label: "Exam", type: "select", options: [{ value: "End semester", label: "End semester" }, { value: "Mid semester", label: "Mid semester" }] },
              { name: "file", label: "PDF file", type: "file", accept: "application/pdf", hint: "PDF only, up to 8 MB. Uploading again replaces the file." },
            ]}
          />
        )}
      </div>
    </section>
  );
}
