import Link from "next/link";
import { notFound } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { fmtDateTime } from "@/lib/format";
import { roleLabel } from "@/lib/users";
import { sendSetupLinkAction, updateUserAction } from "../actions";

export default async function EditUser({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const u = await db.user.findUnique({
    where: { id },
    select: {
      id: true, name: true, email: true, role: true, status: true, rollNo: true, designation: true, createdAt: true,
      enrolments: { select: { semester: true, status: true, course: { select: { name: true } } } },
      teaching: { select: { subject: { select: { code: true, name: true } } } },
    },
  });
  if (!u) notFound();
  return (
    <section className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-2">
      <div>
        <Link href="/dashboard/admin/users" className="text-sm text-brand underline">All users</Link>
        <h1 className="mt-2 text-2xl">{u.name}</h1>
        <p className="text-sm text-muted">{u.email} - {roleLabel.get(u.role)} - added {fmtDateTime(u.createdAt)}</p>
        {u.enrolments.length > 0 && (
          <div className="mt-6"><h2 className="!text-lg">Enrolment</h2>
            <ul className="mt-2 text-sm">{u.enrolments.map((e) => <li key={e.course.name}>{e.course.name}, semester {e.semester} ({e.status.toLowerCase()})</li>)}</ul>
            <p className="mt-1 text-xs text-muted">Change enrolment under Academic structure.</p>
          </div>
        )}
        {u.teaching.length > 0 && (
          <div className="mt-6"><h2 className="!text-lg">Teaching</h2>
            <ul className="mt-2 text-sm">{u.teaching.map((t) => <li key={t.subject.code}>{t.subject.code} {t.subject.name}</li>)}</ul>
          </div>
        )}
        <div className="mt-8 rounded border border-line p-4">
          <h2 className="mb-2 !text-lg">Password setup link</h2>
          <p className="mb-3 text-sm text-muted">Creates a new one-time link. Earlier unused links stop working. All sign-ins keep working until the person sets a new password.</p>
          <ActionForm action={sendSetupLinkAction} submit="Create setup link" hidden={{ id: u.id }} fields={[]} />
        </div>
      </div>
      <div className="h-fit rounded border border-line p-5">
        <h2 className="mb-3 !text-lg">Edit details</h2>
        <ActionForm
          action={updateUserAction}
          submit="Save"
          hidden={{ id: u.id }}
          fields={[
            { name: "name", label: "Full name", defaultValue: u.name },
            ...(u.role === "STUDENT" ? [{ name: "rollNo", label: "Roll number", required: false, defaultValue: u.rollNo ?? "" }] : []),
            ...(u.role === "FACULTY" || u.role === "ADMIN" ? [{ name: "designation", label: "Designation", required: false, defaultValue: u.designation ?? "" }] : []),
            { name: "status", label: "Account status", type: "select" as const, defaultValue: u.status, options: [{ value: "ACTIVE", label: "Active" }, { value: "DISABLED", label: "Disabled (signed out and blocked)" }] },
          ]}
        />
      </div>
    </section>
  );
}
