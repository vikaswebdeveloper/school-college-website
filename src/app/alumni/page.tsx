import type { Metadata } from "next";
import { db } from "@/lib/db";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
export const metadata: Metadata = { title: "Alumni" };

export default async function AlumniPage() {
  const alumni = await db.alumniProfile.findMany({ orderBy: { batch: "desc" }, take: 100 });
  const name = (n: string) => n.replace(/ \(demo\)$/, "");
  return (
    <>
      <PageHeader title="Alumni" lead="Graduates who carry the Northfield name into the world." crumbs={[{ label: "Alumni" }]} />
      <Section>
        {alumni.length === 0 ? <p className="text-muted">No alumni stories yet.</p> : (
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {alumni.map((a) => (
              <li key={a.id} className="flex flex-col rounded-xl border border-line p-6">
                <p className="font-serif text-lg italic text-brand">&ldquo;{a.quote}&rdquo;</p>
                <p className="mt-auto pt-5 font-semibold">{name(a.name)}</p>
                <p className="text-sm text-muted">{a.role}, {a.company}</p>
                <p className="text-xs text-muted">{a.program}, batch of {a.batch}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
