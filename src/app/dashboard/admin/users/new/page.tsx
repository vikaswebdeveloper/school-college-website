import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { ROLES, roleLabel } from "@/lib/users";
import { createUserAction } from "../actions";

export default async function NewUser() {
  await requireRole("ADMIN");
  const courses = await db.course.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  return (
    <section className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl">Add a user</h1>
      <p className="mt-2 text-sm text-muted">The person gets a one-time link to set their own password. Accounts are only ever created here by an admin.</p>
      <div className="mt-6 rounded border border-line p-5">
        <ActionForm
          action={createUserAction}
          submit="Create account"
          fields={[
            { name: "name", label: "Full name" },
            { name: "email", label: "Email", type: "email" },
            { name: "role", label: "Role", type: "select", options: ROLES.map((r) => ({ value: r, label: roleLabel.get(r) ?? r })) },
            { name: "rollNo", label: "Roll number", required: false, hint: "Students only." },
            { name: "designation", label: "Designation", required: false, hint: "Faculty and admins only, for example Assistant Professor." },
            { name: "courseId", label: "Programme", type: "select", required: false, options: courses.map((c) => ({ value: c.id, label: c.name })), hint: "Students only. Enrols them straight away." },
            { name: "semester", label: "Semester", type: "number", required: false, defaultValue: "1" },
          ]}
        />
      </div>
    </section>
  );
}
