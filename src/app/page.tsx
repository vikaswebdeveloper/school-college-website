import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { kindLabel } from "@/lib/notice";
import { photos } from "@/lib/photos";
import { site } from "@/lib/site";

export const revalidate = 300;

const quick = [
  { t: "Programs", d: "Undergraduate and postgraduate degrees.", href: "/academics/programs" },
  { t: "Syllabus", d: "Subject-wise syllabus for every course.", href: "/academics/syllabus" },
  { t: "Admissions", d: "Eligibility, fees and the merit list.", href: "/admissions" },
  { t: "Placements", d: "Recruiters and career outcomes.", href: "/placements" },
];

export default async function Home() {
  const [notices, events, courses, depts, students, faculty] = await Promise.all([
    db.notice.findMany({ orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }], take: 5, select: { id: true, kind: true, title: true, publishedAt: true } }),
    db.event.findMany({ where: { startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, take: 3 }),
    db.course.count(),
    db.department.count(),
    db.user.count({ where: { role: "STUDENT", status: "ACTIVE" } }),
    db.user.count({ where: { role: "FACULTY", status: "ACTIVE" } }),
  ]);
  const stats = [
    [String(courses), "Programmes"],
    [String(depts), "Departments"],
    [String(students), "Students"],
    [String(faculty), "Faculty"],
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-brand-dark text-white">
        <Image src={photos.campus.src} alt="" fill priority sizes="100vw" className="object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-brand-dark/95 via-brand-dark/75 to-brand-dark/30" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 md:py-28">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">Admissions are open</p>
          <h1 className="mt-4 max-w-3xl !text-white">{site.name}</h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">{site.tagline}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/admissions/enquiry" className="rounded-full bg-accent px-6 py-3 font-semibold text-brand-dark hover:brightness-105">
              Admission enquiry
            </Link>
            <Link href="/academics/programs" className="rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10">
              Explore programs
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto -mt-10 max-w-7xl px-4">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quick.map((q) => (
            <li key={q.href}>
              <Link href={q.href} className="block h-full rounded-xl border border-line bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
                <h2 className="!text-lg">{q.t}</h2>
                <p className="mt-1 text-sm text-muted">{q.d}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 lg:grid-cols-[3fr_2fr]">
        <div>
          <div className="flex items-end justify-between">
            <h2>Latest news and notices</h2>
            <Link href="/news" className="text-sm font-medium text-brand underline underline-offset-4">View all</Link>
          </div>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {notices.map((n) => (
              <li key={n.id}>
                <Link href={`/news/${n.id}`} className="flex items-baseline gap-4 py-4 hover:bg-cream">
                  <time dateTime={n.publishedAt.toISOString()} className="w-24 shrink-0 text-sm text-muted">{fmtDate(n.publishedAt)}</time>
                  <span className="font-medium">{n.title.replace("[Demo] ", "")}</span>
                  <span className="ml-auto hidden rounded-full bg-brand-soft px-2.5 py-0.5 text-xs text-brand sm:block">{kindLabel.get(n.kind)}</span>
                </Link>
              </li>
            ))}
            {notices.length === 0 && <li className="py-4 text-muted">No announcements yet.</li>}
          </ul>
        </div>
        <div>
          <div className="flex items-end justify-between">
            <h2>Upcoming events</h2>
            <Link href="/events" className="text-sm font-medium text-brand underline underline-offset-4">View all</Link>
          </div>
          <ul className="mt-6 space-y-4">
            {events.map((e) => (
              <li key={e.id} className="flex gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-brand text-center text-white">
                  <span>
                    <span className="block font-serif text-xl leading-none">{e.startsAt.getUTCDate()}</span>
                    <span className="block text-[0.65rem] uppercase tracking-wide text-white/80">{e.startsAt.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}</span>
                  </span>
                </div>
                <div>
                  <p className="font-medium">{e.title.replace("[Demo] ", "")}</p>
                  <p className="text-sm text-muted">{e.venue}</p>
                </div>
              </li>
            ))}
            {events.length === 0 && <li className="text-muted">No upcoming events.</li>}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16">
        <h2>Life on campus</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-5">
          <figure className="relative overflow-hidden rounded-2xl md:col-span-3">
            <Image src={photos.library.src} alt={photos.library.alt} width={photos.library.w} height={photos.library.h} sizes="(min-width: 768px) 60vw, 100vw" className="h-full w-full object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-dark/90 to-transparent p-5 text-white">
              <p className="font-serif text-xl">A library built for focus</p>
              <Link href="/academics/library" className="text-sm underline underline-offset-4">Library and resources</Link>
            </figcaption>
          </figure>
          <figure className="relative overflow-hidden rounded-2xl md:col-span-2">
            <Image src={photos.atrium.src} alt={photos.atrium.alt} width={photos.atrium.w} height={photos.atrium.h} sizes="(min-width: 768px) 40vw, 100vw" className="h-full w-full object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-dark/90 to-transparent p-5 text-white">
              <p className="font-serif text-xl">Bright, modern learning spaces</p>
              <Link href="/campus/facilities" className="text-sm underline underline-offset-4">Campus facilities</Link>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="bg-cream">
        <dl className="mx-auto grid max-w-7xl gap-8 px-4 py-14 text-center sm:grid-cols-4">
          {stats.map(([n, l]) => (
            <div key={l}>
              <dd className="font-serif text-4xl font-semibold text-brand">{n}</dd>
              <dt className="mt-1 text-sm text-muted">{l}</dt>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
