import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
export const metadata: Metadata = { title: "Courses and Programs" };

export default async function ProgramsPage() {
  const courses = await db.course.findMany({
    orderBy: { name: "asc" },
    select: { code: true, name: true, semesters: true, department: { select: { name: true } } },
  });
  const pg = courses.filter((c) => c.semesters <= 4);
  const ug = courses.filter((c) => c.semesters > 4);
  const Group = ({ title, list }: { title: string; list: typeof courses }) => (
    <>
      <h2 className="mt-10 first:mt-0">{title}</h2>
      <ul className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => (
          <li key={c.code}>
            <Link href={`/academics/programs/${c.code}`} className="block h-full rounded-xl border border-line p-5 transition hover:border-brand hover:shadow-md">
              <h3 className="text-lg">{c.name}</h3>
              <p className="mt-1 text-sm text-muted">{c.department.name}</p>
              <p className="mt-3 text-xs font-medium uppercase tracking-wide text-accent-ink">{c.semesters / 2} years</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
  return (
    <>
      <PageHeader title="Courses and Programs" lead="Undergraduate and postgraduate degrees across eight departments." crumbs={[{ label: "Academics" }, { label: "Programs" }]} />
      <Section>
        {Group({ title: "Undergraduate", list: ug })}
        {Group({ title: "Postgraduate", list: pg })}
      </Section>
    </>
  );
}
