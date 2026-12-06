import { describe, expect, it } from "vitest";
import { footerLegal, navGroups, utilityLinks } from "@/lib/nav";
import { pages } from "@/lib/content";

// Routes implemented as dedicated pages rather than registry entries.
const customRoutes = new Set(["/", "/contact", "/sitemap-page", "/maintenance", "/login", "/admissions/enquiry", "/admissions/merit-list", "/academics/departments", "/academics/programs", "/academics/syllabus", "/news", "/events", "/placements", "/alumni", "/credits", "/academics/pyq", "/academics/timetable", "/campus/gallery"]);
const all = [...navGroups.flatMap((g) => g.links), ...utilityLinks, ...footerLegal];

describe("site health", () => {
  it("every nav/footer link resolves to a real page", () => {
    const broken = all.filter((l) => !(l.href in pages) && !customRoutes.has(l.href));
    expect(broken).toEqual([]);
  });
  it("links are internal, relative paths only", () => {
    for (const l of all) expect(l.href).toMatch(/^\/[a-z0-9\-/]*$/);
  });
  it("no duplicate hrefs inside a nav group", () => {
    for (const g of navGroups) {
      const hrefs = g.links.map((l) => l.href);
      expect(new Set(hrefs).size).toBe(hrefs.length);
    }
  });
  it("every page has a title and lead", () => {
    for (const [path, p] of Object.entries(pages)) {
      expect(p.title, path).toBeTruthy();
      expect(p.lead, path).toBeTruthy();
    }
  });
});
