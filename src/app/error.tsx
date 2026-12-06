"use client";

import Link from "next/link";

// Never render error.message: it can leak internals.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="text-sm text-muted">500</p>
      <h1 className="mt-2 text-3xl font-semibold text-brand">Something went wrong</h1>
      <p className="mt-3 text-muted">An unexpected error occurred. Please try again.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={reset} className="rounded bg-brand px-5 py-2.5 text-white">Try again</button>
        <Link href="/" className="rounded border border-line px-5 py-2.5">Home</Link>
      </div>
    </section>
  );
}
