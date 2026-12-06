export type NavLink = { label: string; href: string };
export type NavGroup = { label: string; blurb: string; links: NavLink[] };

export const navGroups: NavGroup[] = [
  {
    label: "About",
    blurb: "Who we are",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Principal's Message", href: "/about/principal-message" },
      { label: "Mission & Vision", href: "/about/mission-vision" },
      { label: "Administration", href: "/about/administration" },
      { label: "Faculty & Staff", href: "/about/faculty-staff" },
      { label: "Infrastructure", href: "/about/infrastructure" },
      { label: "Achievements", href: "/about/achievements" },
    ],
  },
  {
    label: "Academics",
    blurb: "Study with us",
    links: [
      { label: "Departments", href: "/academics/departments" },
      { label: "Courses & Programs", href: "/academics/programs" },
      { label: "Syllabus", href: "/academics/syllabus" },
      { label: "Academic Calendar", href: "/academics/calendar" },
      { label: "Examination", href: "/academics/examination" },
      { label: "Results", href: "/academics/results" },
      { label: "Time Table", href: "/academics/timetable" },
      { label: "Question Papers", href: "/academics/pyq" },
      { label: "Study Materials", href: "/academics/study-materials" },
      { label: "Library", href: "/academics/library" },
    ],
  },
  {
    label: "Admissions",
    blurb: "Join Northfield",
    links: [
      { label: "Admissions Overview", href: "/admissions" },
      { label: "Admission Guidelines", href: "/admissions/guidelines" },
      { label: "Required Documents", href: "/admissions/documents" },
      { label: "Entrance Examination", href: "/admissions/entrance-exam" },
      { label: "Fee Structure", href: "/admissions/fees" },
      { label: "Scholarships", href: "/admissions/scholarships" },
      { label: "Merit List", href: "/admissions/merit-list" },
      { label: "Admission Enquiry", href: "/admissions/enquiry" },
    ],
  },
  {
    label: "Campus Life",
    blurb: "Beyond the classroom",
    links: [
      { label: "Facilities", href: "/campus/facilities" },
      { label: "Clubs & Societies", href: "/campus/clubs" },
      { label: "Student Support", href: "/campus/student-support" },
      { label: "Internships", href: "/campus/internships" },
      { label: "Attendance Policy", href: "/campus/attendance" },
      { label: "Gallery", href: "/campus/gallery" },
    ],
  },
  {
    label: "News & Events",
    blurb: "What's happening",
    links: [
      { label: "News & Announcements", href: "/news" },
      { label: "Events & Activities", href: "/events" },
    ],
  },
  {
    label: "Placements",
    blurb: "Careers & alumni",
    links: [
      { label: "Placements", href: "/placements" },
      { label: "Alumni", href: "/alumni" },
    ],
  },
];

export const utilityLinks: NavLink[] = [
  { label: "FAQs", href: "/faqs" },
  { label: "Contact", href: "/contact" },
  { label: "Login", href: "/login" },
];

export const footerLegal: NavLink[] = [
  { label: "Privacy Policy", href: "/legal/privacy" },
  { label: "Terms & Conditions", href: "/legal/terms" },
  { label: "Refund Policy", href: "/legal/refund" },
  { label: "Disclaimer", href: "/legal/disclaimer" },
  { label: "Accessibility", href: "/legal/accessibility" },
  { label: "Grievance Redressal", href: "/legal/grievance" },
  { label: "Anti-Ragging Policy", href: "/legal/anti-ragging" },
  { label: "Internal Complaints Committee", href: "/legal/icc" },
  { label: "Mandatory Disclosure", href: "/legal/mandatory-disclosure" },
  { label: "Sitemap", href: "/sitemap-page" },
  { label: "Photo Credits", href: "/credits" },
];
