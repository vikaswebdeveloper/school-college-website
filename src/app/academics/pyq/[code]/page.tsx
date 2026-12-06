import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { CODE_RE } from "@/lib/format";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
type Props = { params: Promise<{ code: string }> };

const load = (code: string) =>
  CODE_RE.test(code)
    ? db.course.findUnique({
        where: { code },
        select: {
          name: true,
          subjects: {
            select: { id: true, code: true, name: true, semester: true, papers: { select: { id: true, year: true, exam: true, fileKey: true }, orderBy: [{ year: "desc" }, { exam: "asc" }] } },
            orderBy: [{ semester: "asc" }, { name: "asc" }],
          },
        },
      })
    : null;

export async function generateStaticParams() {
  return (await db.course.findMany({ select: { code: true } })).map((c) => ({ code: c.code }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).code);
  return c ? { title: `${c.name} question papers` } : {};
}

export default async function PyqCourse({ params }: Props) {
  const c = await load((await params).code);
  if (!c) notFound();
  return (
    <>
      <PageHeader title={`${c.name} question papers`} lead="Sign in with your college account to download a paper." crumbs={[{ label: "Question papers", href: "/academics/pyq" }, { label: c.name }]} />
      <Section>
        <div className="space-y-4">
          {c.subjects.map((s) => (
            <div key={s.id} className="rounded-xl border border-line p-5">
              <h2 className="!text-lg"><span className="font-mono text-xs text-muted">{s.code}</span> {s.name} <span className="text-sm font-normal text-muted">Semester {s.semester}</span></h2>
              {s.papers.length === 0 ? <p className="mt-2 text-sm text-muted">No papers yet.</p> : (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {s.papers.map((p) =>
                    p.fileKey ? (
                      <li key={p.id}><a href={`/api/files/paper/${p.id}`} className="inline-block rounded-full border border-brand px-3 py-1 text-sm text-brand hover:bg-brand-soft">{p.year} {p.exam.split(" ")[0]} (PDF)</a></li>
                    ) : (
                      <li key={p.id} className="rounded-full bg-surface px-3 py-1 text-sm text-muted">{p.year} {p.exam.split(" ")[0]} (coming soon)</li>
                    ),
                  )}
                </ul>
              )}
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
