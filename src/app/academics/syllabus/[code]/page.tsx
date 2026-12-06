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
          subjects: { select: { id: true, code: true, name: true, semester: true, credits: true, syllabus: true }, orderBy: [{ semester: "asc" }, { name: "asc" }] },
        },
      })
    : null;

export async function generateStaticParams() {
  return (await db.course.findMany({ select: { code: true } })).map((c) => ({ code: c.code }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).code);
  return c ? { title: `${c.name} syllabus` } : {};
}

export default async function SyllabusPage({ params }: Props) {
  const c = await load((await params).code);
  if (!c) notFound();
  const bySem = new Map<number, typeof c.subjects>();
  for (const s of c.subjects) bySem.set(s.semester, [...(bySem.get(s.semester) ?? []), s]);
  return (
    <>
      <PageHeader title={`${c.name} syllabus`} crumbs={[{ label: "Syllabus", href: "/academics/syllabus" }, { label: c.name }]} />
      <Section>
        {bySem.size === 0 ? <p className="text-muted">The syllabus will be published soon.</p> : [...bySem].map(([sem, list]) => (
          <div key={sem} className="mb-10">
            <h2>Semester {sem}</h2>
            <div className="mt-4 space-y-3">
              {list.map((s) => (
                <details key={s.id} className="group rounded-xl border border-line open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4">
                    <span>
                      <span className="font-mono text-xs text-muted">{s.code}</span>
                      <span className="ml-2 font-medium text-brand">{s.name}</span>
                    </span>
                    <span className="text-sm text-muted">{s.credits} credits</span>
                  </summary>
                  <div className="border-t border-line px-5 py-4">
                    {s.syllabus ? <ol className="space-y-1.5 text-sm">{s.syllabus.split("\n").map((u) => <li key={u}>{u}</li>)}</ol> : <p className="text-sm text-muted">Syllabus not yet published.</p>}
                  </div>
                </details>
              ))}
            </div>
          </div>
        ))}
      </Section>
    </>
  );
}
