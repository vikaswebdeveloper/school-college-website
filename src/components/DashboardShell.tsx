import Link from "next/link";

type Item = string | { label: string; href: string };

export default function DashboardShell({ title, items }: { title: string; items: Item[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-brand">{title}</h1>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) =>
          typeof i === "string" ? (
            <li key={i} className="rounded border border-line p-4 text-sm text-muted">{i} <span className="text-xs">(coming soon)</span></li>
          ) : (
            <li key={i.href}>
              <Link href={i.href} className="block rounded border border-line p-4 text-sm font-medium text-brand hover:border-brand">{i.label}</Link>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
