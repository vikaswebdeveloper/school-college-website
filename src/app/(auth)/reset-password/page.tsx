import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import { resetPasswordAction } from "../actions";

export const metadata: Metadata = { title: "Reset Password", robots: { index: false } };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthShell title="Set a new password" links={[{ href: "/forgot-password", label: "Request a new link" }]}>
      <ActionForm
        action={resetPasswordAction}
        submit="Update password"
        hidden={{ token: typeof token === "string" ? token.slice(0, 100) : "" }}
        fields={[
          { name: "password", label: "New password", type: "password", autoComplete: "new-password", hint: "At least 12 characters." },
          { name: "confirm", label: "Confirm password", type: "password", autoComplete: "new-password" },
        ]}
      />
    </AuthShell>
  );
}
