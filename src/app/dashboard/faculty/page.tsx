import DashboardShell from "@/components/DashboardShell";
import { requireRole } from "@/lib/auth/session";

export default async function FacultyDashboard() {
  await requireRole("FACULTY");
  return (
    <DashboardShell
      title="Faculty Dashboard"
      items={[{ label: "Question Papers (PYQ)", href: "/dashboard/papers" }, { label: "My Classes & Student Lists", href: "/dashboard/faculty/classes" }, { label: "Study Materials", href: "/dashboard/faculty/materials" }, { label: "Assignments & Grading", href: "/dashboard/faculty/assignments" }, { label: "Attendance Entry", href: "/dashboard/faculty/attendance" }, { label: "Upload Results", href: "/dashboard/results" }, "Notifications"]}
    />
  );
}
