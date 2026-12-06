import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
export const metadata: Metadata = { title: "Time Table" };

export default async function TimetableIndex() {
  const depts = await db.department.findMany({
    orderBy: { name: "asc" },
    select: { code: true, name: true, courses: { select: { code: true, name: true }, orderBy: { name: "asc" } } },
  });
  return (
    <>
      <PageHeader title="Time Table" lead="Choose your programme to see the weekly class timetable." crumbs={[{ label: "Academics" }, { label: "Time table" }]} />
      <Section>
        <div className="grid gap-8 md:grid-cols-2">
          {depts.map((d) => (
            <div key={d.code}>
              <h2 className="text-xl">{d.name}</h2>
              <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
                {d.courses.map((c) => (
                  <li key={c.code}>
                    <Link href={`/academics/timetable/${c.code}`} className="flex items-center justify-between px-4 py-3 text-sm hover:bg-brand-soft">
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
