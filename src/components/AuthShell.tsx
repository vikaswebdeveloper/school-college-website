import Link from "next/link";

export default function AuthShell({
  title,
  children,
  links,
}: {
  title: string;
  children: React.ReactNode;
  links?: { href: string; label: string }[];
}) {
  return (
    <section className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-2xl font-semibold text-brand">{title}</h1>
      <div className="mt-6 rounded border border-line p-6">{children}</div>
      {links && (
        <p className="mt-4 flex flex-wrap gap-x-4 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-brand underline">{l.label}</Link>
          ))}
        </p>
      )}
    </section>
  );
}
