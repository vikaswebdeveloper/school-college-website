import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import { loginAction } from "../actions";

export const metadata: Metadata = { title: "Login", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ verified?: string; reset?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell
      title="Login"
      links={[
        { href: "/forgot-password", label: "Forgot password?" },
      ]}
    >
      {sp.verified && <p role="status" className="mb-4 text-sm text-green-800">Email verified. You can log in now.</p>}
      {sp.reset && <p role="status" className="mb-4 text-sm text-green-800">Password updated. Please log in.</p>}
      <ActionForm
        action={loginAction}
        submit="Log in"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "username" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
    </AuthShell>
  );
}
