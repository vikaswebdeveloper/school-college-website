import type { Metadata } from "next";

export const metadata: Metadata = { title: "Under Maintenance", robots: { index: false } };

export default function Maintenance() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold text-brand">We&apos;ll be right back</h1>
      <p className="mt-3 text-muted">The site is undergoing scheduled maintenance. Please check back shortly.</p>
    </section>
  );
}
