import { redirect } from "next/navigation";
import { dashboardPath, getSession } from "@/lib/auth/session";

export default async function DashboardIndex() {
  const s = await getSession();
  redirect(s ? dashboardPath(s.user.role) : "/login");
}
