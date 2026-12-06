import DashboardShell from "@/components/DashboardShell";
import { requireRole } from "@/lib/auth/session";

export default async function AdminDashboard() {
  await requireRole("ADMIN");
  return (
    <DashboardShell
      title="Admin Dashboard"
      items={[{ label: "Upload Results", href: "/dashboard/results" }, { label: "Time Table", href: "/dashboard/admin/timetable" }, { label: "Notices", href: "/dashboard/admin/notices" }, { label: "Events", href: "/dashboard/admin/events" }, { label: "Question Papers (PYQ)", href: "/dashboard/papers" }, { label: "Admission Records", href: "/dashboard/admin/admissions" }, { label: "Attendance Records", href: "/dashboard/admin/attendance" }, { label: "Enquiries and Messages", href: "/dashboard/admin/enquiries" }, { label: "Academic Structure & Enrolment", href: "/dashboard/admin/academics" }, { label: "Users (students, faculty, staff)", href: "/dashboard/admin/users" }, { label: "Gallery", href: "/dashboard/admin/gallery" }, "User Roles & Permissions", "Audit Logs"]}
    />
  );
}
