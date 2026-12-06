import type { Metadata } from "next";
import Link from "next/link";
import { navGroups } from "@/lib/nav";

export const metadata: Metadata = { title: "Sitemap" };

export default function SitemapPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold text-brand">Sitemap</h1>
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {navGroups.map((g) => (
          <div key={g.label}>
            <h2 className="font-semibold">{g.label}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {g.links.map((l) => (
                <li key={l.href}><Link href={l.href} className="text-brand hover:underline">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
