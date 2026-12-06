import Link from "next/link";

type Crumb = { label: string; href?: string };

export default function PageHeader({ title, lead, crumbs = [] }: { title: string; lead?: string; crumbs?: Crumb[] }) {
  return (
    <section className="border-b border-line bg-cream">
      <div className="mx-auto max-w-7xl px-4 py-10 md:py-14">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <Link href="/" className="hover:text-brand hover:underline">Home</Link>
          {crumbs.map((c) => (
            <span key={c.label}>
              {" / "}
              {c.href ? <Link href={c.href} className="hover:text-brand hover:underline">{c.label}</Link> : c.label}
            </span>
          ))}
        </nav>
        <h1 className="mt-3">{title}</h1>
        {lead && <p className="mt-3 max-w-2xl text-lg text-muted">{lead}</p>}
      </div>
    </section>
  );
}
