import type { Metadata } from "next";
import { getSession } from "@/lib/auth/session";
import { logoutAction } from "@/app/(auth)/actions";
import Link from "next/link";
import { redirect } from "next/navigation";

// Needs the per-request nonce CSP from src/proxy.ts, so never prerender.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/login");
  return (
    <>
      <div className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 text-sm">
          <p>
            Signed in as <strong>{s.user.name}</strong> <span className="text-muted">({s.user.role.toLowerCase()})</span>
          </p>
          <div className="flex items-center gap-2">
            <Link href="/dashboard/account" className="rounded border border-line bg-white px-3 py-1.5 hover:bg-surface">My account</Link>
            <form action={logoutAction}>
              <button className="rounded border border-line bg-white px-3 py-1.5 hover:bg-surface">Log out</button>
            </form>
          </div>
        </div>
      </div>
      {children}
    </>
  );
}
