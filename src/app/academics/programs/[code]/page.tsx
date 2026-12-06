import type { Metadata } from "next";
import Link from "next/link";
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
          code: true,
          semesters: true,
          department: { select: { name: true, code: true } },
          subjects: { select: { code: true, name: true, semester: true, credits: true }, orderBy: [{ semester: "asc" }, { name: "asc" }] },
        },
      })
    : null;

export async function generateStaticParams() {
  return (await db.course.findMany({ select: { code: true } })).map((c) => ({ code: c.code }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).code);
  return c ? { title: c.name } : {};
}

export default async function ProgramPage({ params }: Props) {
  const c = await load((await params).code);
  if (!c) notFound();
  const bySem = new Map<number, typeof c.subjects>();
  for (const s of c.subjects) bySem.set(s.semester, [...(bySem.get(s.semester) ?? []), s]);
  return (
    <>
      <PageHeader
        title={c.name}
        lead={`${c.semesters / 2} year programme, ${c.semesters} semesters. Offered by the department of ${c.department.name}.`}
        crumbs={[{ label: "Programs", href: "/academics/programs" }, { label: c.name }]}
      />
      <Section>
        <div className="flex flex-wrap gap-3">
          <Link href={`/academics/syllabus/${c.code}`} className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">View full syllabus</Link>
          <Link href="/admissions/enquiry" className="rounded-full border border-brand px-5 py-2.5 text-sm font-semibold text-brand hover:bg-brand-soft">Admission enquiry</Link>
        </div>
        <h2 className="mt-10">Subjects</h2>
        {bySem.size === 0 ? <p className="mt-3 text-muted">Subjects will be listed soon.</p> : [...bySem].map(([sem, list]) => (
          <div key={sem} className="mt-6">
            <h3>Semester {sem}</h3>
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
              {list.map((s) => (
                <li key={s.code} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <span><span className="font-mono text-xs text-muted">{s.code}</span> <span className="ml-2 font-medium">{s.name}</span></span>
                  <span className="text-muted">{s.credits} credits</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Section>
    </>
  );
}
