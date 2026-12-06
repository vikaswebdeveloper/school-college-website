import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";

export default async function AcademicsIndex() {
  await requireRole("ADMIN");
  redirect("/dashboard/admin/academics/departments");
}
