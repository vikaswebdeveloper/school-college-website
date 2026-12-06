import type { Metadata } from "next";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import { programs } from "@/lib/admissions";
import { enquiryAction } from "../actions";

export const metadata: Metadata = { title: "Admission Enquiry" };

export default function EnquiryPage() {
  return (
    <AuthShell title="Admission Enquiry">
      <ActionForm
        action={enquiryAction}
        submit="Send enquiry"
        honeypot="website"
        fields={[
          { name: "name", label: "Your name", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "phone", label: "Phone", type: "tel", autoComplete: "tel", required: false },
          { name: "program", label: "Programme of interest", type: "select", required: false, options: programs.map((p) => ({ value: p.code, label: p.name })) },
          { name: "message", label: "Your question", type: "textarea" },
        ]}
      />
    </AuthShell>
  );
}
