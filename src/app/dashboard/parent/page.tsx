import DashboardShell from "@/components/DashboardShell";
import { requireRole } from "@/lib/auth/session";

export default async function ParentDashboard() {
  await requireRole("PARENT");
  return (
    <DashboardShell
      title="Parent Dashboard"
      items={["Ward Profile", "Attendance", "Results", "Fee Details", "Notifications"]}
    />
  );
}
