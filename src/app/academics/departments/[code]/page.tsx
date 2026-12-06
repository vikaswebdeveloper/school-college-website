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
    ? db.department.findUnique({
        where: { code },
        select: {
          name: true,
          courses: { select: { code: true, name: true, semesters: true }, orderBy: { name: "asc" } },
        },
      })
    : null;

export async function generateStaticParams() {
  return (await db.department.findMany({ select: { code: true } })).map((d) => ({ code: d.code }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load((await params).code);
  return d ? { title: d.name } : {};
}

export default async function DepartmentPage({ params }: Props) {
  const d = await load((await params).code);
  if (!d) notFound();
  // Faculty are listed by department through the subjects they teach.
  const { code } = await params;
  const faculty = await db.user.findMany({
    where: { role: "FACULTY", status: "ACTIVE", teaching: { some: { subject: { course: { department: { code } } } } } },
    select: { id: true, name: true, designation: true },
    orderBy: { name: "asc" },
    take: 60,
  });
  return (
    <>
      <PageHeader title={d.name} crumbs={[{ label: "Departments", href: "/academics/departments" }, { label: d.name }]} />
      <Section>
        <h2>Programmes</h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {d.courses.map((c) => (
            <li key={c.code}>
              <Link href={`/academics/programs/${c.code}`} className="block h-full rounded-xl border border-line p-5 hover:border-brand hover:shadow-md">
                <h3 className="text-lg">{c.name}</h3>
                <p className="mt-1 text-sm text-muted">{c.semesters / 2} years, {c.semesters} semesters</p>
              </Link>
            </li>
          ))}
        </ul>
        {faculty.length > 0 && (
          <>
            <h2 className="mt-12">Faculty</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {faculty.map((f) => (
                <li key={f.id} className="rounded-lg bg-surface px-4 py-3">
                  <p className="font-medium">{f.name}</p>
                  <p className="text-sm text-muted">{f.designation ?? "Faculty"}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
    </>
  );
}
