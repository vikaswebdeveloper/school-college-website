import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
export const metadata: Metadata = { title: "Question Papers" };

export default async function PyqIndex() {
  const depts = await db.department.findMany({
    orderBy: { name: "asc" },
    select: { code: true, name: true, courses: { select: { code: true, name: true }, orderBy: { name: "asc" } } },
  });
  return (
    <>
      <PageHeader title="Previous Year Question Papers" lead="Choose your programme. Papers can be downloaded after you sign in." crumbs={[{ label: "Academics" }, { label: "Question papers" }]} />
      <Section>
        <div className="grid gap-8 md:grid-cols-2">
          {depts.map((d) => (
            <div key={d.code}>
              <h2 className="text-xl">{d.name}</h2>
              <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
                {d.courses.map((c) => (
                  <li key={c.code}>
                    <Link href={`/academics/pyq/${c.code}`} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-brand-soft">
                      {c.name}<span aria-hidden className="text-muted">&rarr;</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
