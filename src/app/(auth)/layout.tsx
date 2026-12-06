// Auth pages use the per-request nonce CSP from src/proxy.ts, so never prerender.
export const dynamic = "force-dynamic";

export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
