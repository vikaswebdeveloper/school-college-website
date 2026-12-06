import Link from "next/link";

const tabs = [
  ["Departments", "departments"],
  ["Courses", "courses"],
  ["Subjects", "subjects"],
  ["Enrolments", "enrolments"],
  ["Faculty assignments", "assignments"],
] as const;

export default function AcademicsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <nav aria-label="Academic management" className="border-b border-line">
        <ul className="mx-auto flex max-w-6xl flex-wrap gap-1 px-4 py-2 text-sm">
          {tabs.map(([label, slug]) => (
            <li key={slug}>
              <Link href={`/dashboard/admin/academics/${slug}`} className="block rounded px-3 py-1.5 hover:bg-surface">{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </>
  );
}
