import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { roleLabel } from "@/lib/users";
import { changePasswordAction } from "./actions";

export default async function AccountPage() {
  const me = await requireRole("STUDENT", "FACULTY", "PARENT", "ADMIN");
  // Always the signed-in user's own record.
  const u = await db.user.findUnique({
    where: { id: me.id },
    select: {
      name: true, email: true, role: true, rollNo: true, designation: true, createdAt: true,
      enrolments: { where: { status: "ACTIVE" }, select: { semester: true, course: { select: { name: true, department: { select: { name: true } } } } } },
    },
  });
  if (!u) return null;
  const rows: [string, string][] = [
    ["Name", u.name],
    ["Email", u.email],
    ["Role", roleLabel.get(u.role) ?? u.role],
    ...(u.rollNo ? [["Roll number", u.rollNo] as [string, string]] : []),
    ...(u.designation ? [["Designation", u.designation] as [string, string]] : []),
    ...u.enrolments.map((e): [string, string] => ["Programme", `${e.course.name}, semester ${e.semester} (${e.course.department.name})`]),
  ];
  return (
    <section className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-2">
      <div>
        <h1 className="text-2xl">My account</h1>
        <p className="mt-1 text-sm text-muted">To change your name, email or programme, contact the college office.</p>
        <dl className="mt-6 divide-y divide-line rounded-xl border border-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 p-3"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
          ))}
        </dl>
      </div>
      <div className="h-fit rounded border border-line p-5">
        <h2 className="mb-3 !text-lg">Change password</h2>
        <ActionForm
          action={changePasswordAction}
          submit="Change password"
          fields={[
            { name: "current", label: "Current password", type: "password", autoComplete: "current-password" },
            { name: "password", label: "New password", type: "password", autoComplete: "new-password", hint: "At least 12 characters. A passphrase works well." },
            { name: "confirm", label: "Confirm new password", type: "password", autoComplete: "new-password" },
          ]}
        />
      </div>
    </section>
  );
}
