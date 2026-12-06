import Link from "next/link";
import { navGroups, utilityLinks } from "@/lib/nav";
import { site } from "@/lib/site";
import SearchDialog from "@/components/SearchDialog";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      {/* Utility bar */}
      <div className="bg-brand-dark text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-[0.8125rem]">
          <span className="hidden text-white/70 sm:block">{site.tagline}</span>
          <nav aria-label="Utility" className="ml-auto flex items-center gap-5">
            {utilityLinks.map((l) => (
              <Link key={l.href} href={l.href} className="text-white/85 hover:text-white hover:underline">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Main bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-3 py-3" aria-label={`${site.name} home`}>
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand font-serif text-base font-semibold text-white ring-2 ring-accent/60">
            {site.short}
          </span>
          <span className="font-serif text-xl font-semibold text-brand">{site.name}</span>
        </Link>

        {/* Desktop mega menu: CSS only (hover and keyboard focus), no JavaScript cost */}
        <nav aria-label="Main" className="hidden self-stretch lg:block">
          <ul className="flex h-full items-center">
            {navGroups.map((g, i) => (
              <li key={g.label} className="group static flex h-full items-center">
                <button
                  type="button"
                  aria-haspopup="true"
                  className="flex h-full items-center gap-1 px-3 text-sm font-medium text-ink hover:text-brand group-focus-within:text-brand"
                >
                  {g.label}
                  <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" className="text-muted transition group-hover:rotate-180 group-focus-within:rotate-180">
                    <path d="m1 3 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
                <div
                  className={`invisible absolute top-full w-[36rem] max-w-[calc(100vw-2rem)] pt-0 opacity-0 transition duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 ${
                    i >= navGroups.length - 2 ? "right-4" : "left-1/2 -translate-x-1/2"
                  }`}
                >
                  <div className="grid grid-cols-[1fr_2fr] overflow-hidden rounded-b-xl border border-line bg-white shadow-xl">
                    <div className="bg-cream p-5">
                      <p className="font-serif text-lg font-semibold text-brand">{g.label}</p>
                      <p className="mt-1 text-sm text-muted">{g.blurb}</p>
                      <Link href={g.links[0].href} className="mt-4 inline-block text-sm font-medium text-accent-ink underline underline-offset-4">
                        {g.links[0].label}
                      </Link>
                    </div>
                    <ul className="grid grid-cols-2 content-start gap-x-2 p-3">
                      {g.links.map((l) => (
                        <li key={l.href}>
                          <Link href={l.href} className="block rounded-md px-3 py-2 text-sm text-ink hover:bg-brand-soft hover:text-brand">
                            {l.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 py-3">
          <SearchDialog />
          <Link
            href="/admissions"
            className="hidden rounded-full bg-accent px-4 py-2 text-sm font-semibold text-brand-dark hover:brightness-105 sm:block"
          >
            Admissions
          </Link>

          {/* Mobile nav (no JS: native details) */}
          <details className="relative lg:hidden">
            <summary className="cursor-pointer list-none rounded-md border border-line px-3 py-2 text-sm font-medium">
              Menu
            </summary>
            <nav
              aria-label="Mobile"
              className="absolute right-0 top-full mt-2 max-h-[75vh] w-72 overflow-y-auto rounded-xl border border-line bg-white p-2 shadow-xl"
            >
              {navGroups.map((g) => (
                <details key={g.label} className="border-b border-line last:border-0">
                  <summary className="cursor-pointer list-none px-3 py-3 text-sm font-medium">{g.label}</summary>
                  <ul className="pb-2">
                    {g.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className="block px-5 py-1.5 text-sm text-muted hover:text-brand">
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
              <Link href="/admissions" className="m-2 block rounded-full bg-accent px-4 py-2 text-center text-sm font-semibold text-brand-dark">
                Admissions
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
