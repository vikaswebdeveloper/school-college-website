import DashboardShell from "@/components/DashboardShell";
import { requireRole } from "@/lib/auth/session";

export default async function StudentDashboard() {
  await requireRole("STUDENT");
  return (
    <DashboardShell
      title="Student Dashboard"
      items={[{ label: "My Admission Record", href: "/dashboard/student/admission" }, { label: "My Profile and Password", href: "/dashboard/account" }, { label: "My Courses", href: "/dashboard/student/courses" }, { label: "Study Materials", href: "/dashboard/student/materials" }, { label: "Assignments", href: "/dashboard/student/assignments" }, { label: "My Attendance", href: "/dashboard/student/attendance" }, { label: "Examination Results", href: "/dashboard/student/results" }, "Fee Details", "Notifications"]}
    />
  );
}
