import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import { forgotPasswordAction } from "../actions";

export const metadata: Metadata = { title: "Forgot Password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell title="Forgot password" links={[{ href: "/login", label: "Back to login" }]}>
      <ActionForm
        action={forgotPasswordAction}
        submit="Send reset link"
        fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]}
      />
    </AuthShell>
  );
}
