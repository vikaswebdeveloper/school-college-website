import { pages } from "@/lib/content";

export type SearchItem = { title: string; href: string; lead: string; section: string };

// Loaded lazily by the search dialog so it never weighs on first page load.
export const searchIndex: SearchItem[] = [
  ...Object.entries(pages).map(([href, p]) => ({
    title: p.title,
    href,
    lead: p.lead,
    section: href.split("/")[1]?.replace(/-/g, " ") ?? "",
  })),
  { title: "Departments", href: "/academics/departments", lead: "Our academic departments and their programmes.", section: "academics" },
  { title: "Courses and Programs", href: "/academics/programs", lead: "Undergraduate and postgraduate programmes.", section: "academics" },
  { title: "Syllabus", href: "/academics/syllabus", lead: "Course-wise syllabus for every programme.", section: "academics" },
  { title: "News and Announcements", href: "/news", lead: "Latest news, notices and circulars.", section: "news" },
  { title: "Events and Activities", href: "/events", lead: "Upcoming and past events.", section: "events" },
  { title: "Placements", href: "/placements", lead: "Recruiters, packages and placement records.", section: "placements" },
  { title: "Alumni", href: "/alumni", lead: "Stories from our graduates.", section: "alumni" },
  { title: "Question Papers", href: "/academics/pyq", lead: "Previous year question papers by programme and subject.", section: "academics pyq" },
  { title: "Time Table", href: "/academics/timetable", lead: "Weekly class timetable by programme and semester.", section: "academics" },
  { title: "Gallery", href: "/campus/gallery", lead: "Photos from around campus.", section: "campus" },
  { title: "Contact Us", href: "/contact", lead: "Address, phone, email and a contact form.", section: "contact" },
  { title: "Admission Enquiry", href: "/admissions/enquiry", lead: "Ask a question about admissions.", section: "admissions" },
  { title: "Admission Merit List", href: "/admissions/merit-list", lead: "Published merit ranks.", section: "admissions" },
  { title: "Login", href: "/login", lead: "Student, faculty and staff portal sign in.", section: "portal" },
];

export function searchSite(query: string, limit = 8): SearchItem[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const scored: { item: SearchItem; score: number }[] = [];
  for (const item of searchIndex) {
    const title = item.title.toLowerCase();
    const rest = `${item.lead} ${item.section}`.toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (title.startsWith(t)) score += 6;
      else if (title.includes(t)) score += 4;
      else if (rest.includes(t)) score += 1;
      else {
        score = 0;
        break;
      }
    }
    if (score > 0) scored.push({ item, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.item);
}
