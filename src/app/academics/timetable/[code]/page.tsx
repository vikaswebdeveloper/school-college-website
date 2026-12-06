import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { CODE_RE } from "@/lib/format";
import { buildGrid, dayName } from "@/lib/timetable";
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
          timetableSlots: {
            select: { semester: true, day: true, startTime: true, endTime: true, room: true, subject: { select: { code: true, name: true } } },
            orderBy: [{ semester: "asc" }, { day: "asc" }, { startTime: "asc" }],
          },
        },
      })
    : null;

export async function generateStaticParams() {
  return (await db.course.findMany({ select: { code: true } })).map((c) => ({ code: c.code }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).code);
  return c ? { title: `${c.name} time table` } : {};
}

export default async function TimetablePage({ params }: Props) {
  const c = await load((await params).code);
  if (!c) notFound();
  const bySem = new Map<number, typeof c.timetableSlots>();
  for (const s of c.timetableSlots) bySem.set(s.semester, [...(bySem.get(s.semester) ?? []), s]);
  return (
    <>
      <PageHeader title={`${c.name} time table`} crumbs={[{ label: "Time table", href: "/academics/timetable" }, { label: c.name }]} />
      <Section>
        {bySem.size === 0 ? <p className="text-muted">The timetable will be published soon.</p> : [...bySem].map(([sem, slots]) => {
          const g = buildGrid(slots);
          return (
            <div key={sem} className="mb-12">
              <h2>Semester {sem}</h2>
              <div className="mt-4 overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[40rem] text-left text-sm">
                  <thead className="bg-surface text-muted">
                    <tr>
                      <th className="p-3">Day</th>
                      {g.periods.map(([start, end]) => <th key={start} className="p-3 font-medium">{start} - {end}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {g.days.map((d) => (
                      <tr key={d}>
                        <th scope="row" className="p-3 font-medium text-brand">{dayName(d)}</th>
                        {g.periods.map(([start]) => {
                          const cell = g.at(d, start);
                          return (
                            <td key={start} className="p-3 align-top">
                              {cell ? (<><span className="font-medium">{cell.subject.name}</span><span className="block text-xs text-muted">{cell.room}</span></>) : <span className="text-muted">-</span>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </Section>
    </>
  );
}
