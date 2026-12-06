import Link from "next/link";
import { footerLegal, navGroups } from "@/lib/nav";
import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-auto bg-brand-dark text-white/80">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-4">
        <div>
          <p className="font-serif text-xl font-semibold text-white">{site.name}</p>
          <address className="mt-2 text-sm not-italic">
            {site.address}
            <br />
            {site.phone}
            <br />
            {site.email}
          </address>
        </div>
        {navGroups.slice(0, 3).map((g) => (
          <div key={g.label}>
            <p className="font-medium text-white">{g.label}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {g.links.slice(0, 5).map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-white hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-4 text-xs">
          {footerLegal.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-white hover:underline">
              {l.label}
            </Link>
          ))}
          <span className="ml-auto">© {new Date().getFullYear()} {site.name}. Placeholder site.</span>
        </div>
      </div>
    </footer>
  );
}
