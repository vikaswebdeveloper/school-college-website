import type { Metadata } from "next";
import { verifyEmailAction } from "../actions";
import AuthShell from "@/components/AuthShell";
import ActionForm from "@/components/ActionForm";

export const metadata: Metadata = { title: "Verify Email", robots: { index: false } };

// The token is consumed by an explicit button press (POST), not on page load,
// so email scanners and link previewers cannot burn it.
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Verify your email">
      <p className="mb-4 text-sm text-muted">Press the button to confirm your email address.</p>
      <ActionForm action={verifyEmailAction} fields={[]} submit="Confirm email" hidden={{ token: typeof token === "string" ? token.slice(0, 100) : "" }} />
    </AuthShell>
  );
}
