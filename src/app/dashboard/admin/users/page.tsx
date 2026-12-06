import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { PAGE_SIZE, ROLES, roleLabel, userSearchSchema } from "@/lib/users";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireRole("ADMIN");
  const parsed = userSearchSchema.safeParse(await searchParams);
  const { q, role, page } = parsed.success ? parsed.data : { q: undefined, role: undefined, page: 1 };
  const where = {
    ...(role ? { role } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { rollNo: { contains: q, mode: "insensitive" as const } }] } : {}),
  };
  const [users, total] = await Promise.all([
    db.user.findMany({
      where,
      select: { id: true, name: true, email: true, role: true, status: true, rollNo: true, designation: true },
      orderBy: [{ role: "asc" }, { name: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.user.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (n: number) => `/dashboard/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(role ? { role } : {}), page: String(n) })}`;
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">Users</h1>
        <Link href="/dashboard/admin/users/new" className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark">Add a user</Link>
      </div>
      <form className="mt-4 flex flex-wrap items-end gap-3">
        <div className="grow">
          <label htmlFor="q" className="text-sm font-medium">Search</label>
          <input id="q" name="q" defaultValue={q} placeholder="Name, email or roll number" maxLength={60} className="mt-1 w-full rounded border border-line px-3 py-2" />
        </div>
        <div>
          <label htmlFor="role" className="text-sm font-medium">Role</label>
          <select id="role" name="role" defaultValue={role ?? ""} className="mt-1 rounded border border-line px-3 py-2">
            <option value="">All</option>
            {ROLES.map((r) => <option key={r} value={r}>{roleLabel.get(r)}</option>)}
          </select>
        </div>
        <button className="rounded border border-line px-4 py-2 hover:bg-surface">Search</button>
      </form>
      <p className="mt-4 text-sm text-muted">{total} user(s)</p>
      <div className="mt-2 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="bg-surface text-muted"><tr><th className="p-3">Name</th><th className="p-3">Role</th><th className="p-3">Roll / designation</th><th className="p-3">Status</th></tr></thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3"><Link href={`/dashboard/admin/users/${u.id}`} className="font-medium text-brand hover:underline">{u.name}</Link><span className="block text-xs text-muted">{u.email}</span></td>
                <td className="p-3">{roleLabel.get(u.role)}</td>
                <td className="p-3 text-muted">{u.rollNo ?? u.designation ?? "-"}</td>
                <td className={`p-3 ${u.status === "ACTIVE" ? "" : "font-medium text-red-700"}`}>{u.status === "ACTIVE" ? "Active" : "Disabled"}</td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan={4} className="p-4 text-muted">No users match.</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center gap-3 text-sm">
          {page > 1 && <Link href={link(page - 1)} className="underline">Previous</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link href={link(page + 1)} className="underline">Next</Link>}
        </nav>
      )}
    </section>
  );
}
