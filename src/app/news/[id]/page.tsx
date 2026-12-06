import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { kindLabel } from "@/lib/notice";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
type Props = { params: Promise<{ id: string }> };

const ID_RE = /^[a-z0-9]{10,40}$/i;
const load = (id: string) => (ID_RE.test(id) ? db.notice.findUnique({ where: { id } }) : null);

export async function generateStaticParams() {
  const rows = await db.notice.findMany({ select: { id: true }, take: 200 });
  return rows.map((r) => ({ id: r.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = await load((await params).id);
  return n ? { title: n.title, description: n.summary } : {};
}

export default async function NoticePage({ params }: Props) {
  const n = await load((await params).id);
  if (!n) notFound();
  return (
    <>
      <PageHeader title={n.title} crumbs={[{ label: "News", href: "/news" }, { label: kindLabel.get(n.kind) ?? "Notice" }]} />
      <Section>
        <article className="max-w-3xl">
          <p className="text-sm text-muted">
            {kindLabel.get(n.kind)} - <time dateTime={n.publishedAt.toISOString()}>{fmtDate(n.publishedAt)}</time>
          </p>
          <p className="mt-4 text-lg">{n.summary}</p>
          <p className="mt-4 whitespace-pre-line">{n.body}</p>
        </article>
      </Section>
    </>
  );
}
