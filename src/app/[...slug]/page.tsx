import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pages } from "@/lib/content";

type Props = { params: Promise<{ slug: string[] }> };

// Map lookup: prototype keys like "/__proto__" can never resolve.
const registry = new Map(Object.entries(pages));
// Pre-build every registered page; unknown paths 404 without rendering.
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(pages).map((p) => ({ slug: p.split("/").filter(Boolean) }));
}

const lookup = (slug: string[]) => {
  const path = "/" + slug.join("/");
  const def = registry.get(path);
  return def ? { path, def } : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hit = lookup((await params).slug);
  return hit ? { title: hit.def.title, description: hit.def.lead } : {};
}

export default async function InfoPage({ params }: Props) {
  const hit = lookup((await params).slug);
  if (!hit) notFound();
  const { path, def } = hit;
  const crumbs = path.split("/").filter(Boolean);

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-muted">
            <Link href="/" className="hover:underline">Home</Link>
            {crumbs.slice(0, -1).map((c) => (
              <span key={c}> / <span className="capitalize">{c.replace(/-/g, " ")}</span></span>
            ))}
          </nav>
          <h1 className="mt-2 text-3xl font-semibold text-brand">{def.title}</h1>
          <p className="mt-2 max-w-2xl text-muted">{def.lead}</p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-10">
        {def.note && (
          <p role="note" className="mb-6 max-w-2xl rounded border-l-4 border-accent bg-surface p-4 text-sm">
            {def.note}
          </p>
        )}
        {def.points && (
          <ul className="grid max-w-3xl gap-3 sm:grid-cols-2">
            {def.points.map((p) => (
              <li key={p} className="rounded border border-line p-4 text-sm">{p}</li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
