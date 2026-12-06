import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { kindLabel } from "@/lib/notice";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
export const metadata: Metadata = { title: "News and Announcements" };

export default async function NewsPage() {
  const items = await db.notice.findMany({
    orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
    select: { id: true, kind: true, title: true, summary: true, pinned: true, publishedAt: true },
    take: 100,
  });
  return (
    <>
      <PageHeader title="News and Announcements" lead="Notices, circulars, examination updates and campus news." crumbs={[{ label: "News" }]} />
      <Section>
        {items.length === 0 ? (
          <p className="text-muted">No announcements have been published yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((n) => (
              <li key={n.id} className="py-5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-brand-soft px-2.5 py-0.5 font-medium text-brand">{kindLabel.get(n.kind) ?? n.kind}</span>
                  {n.pinned && <span className="rounded-full bg-accent/20 px-2.5 py-0.5 font-medium text-accent-ink">Pinned</span>}
                  <time dateTime={n.publishedAt.toISOString()} className="text-muted">{fmtDate(n.publishedAt)}</time>
                </div>
                <h2 className="mt-2 text-xl">
                  <Link href={`/news/${n.id}`} className="hover:underline">{n.title}</Link>
                </h2>
                <p className="mt-1 max-w-3xl text-muted">{n.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
