import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
export const metadata: Metadata = { title: "Departments" };

export default async function DepartmentsPage() {
  const depts = await db.department.findMany({
    orderBy: { name: "asc" },
    select: { code: true, name: true, courses: { select: { code: true, name: true }, orderBy: { name: "asc" } } },
  });
  return (
    <>
      <PageHeader title="Departments" lead="Our academic departments and the programmes each one offers." crumbs={[{ label: "Academics" }, { label: "Departments" }]} />
      <Section>
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {depts.map((d) => (
            <li key={d.code} className="rounded-xl border border-line p-6 transition hover:border-brand hover:shadow-md">
              <h2 className="text-xl"><Link href={`/academics/departments/${d.code}`} className="hover:underline">{d.name}</Link></h2>
              <p className="mt-1 text-sm text-muted">{d.courses.length} programmes</p>
              <ul className="mt-3 space-y-1 text-sm">
                {d.courses.slice(0, 4).map((c) => <li key={c.code}>{c.name}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
