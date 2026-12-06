export type PageDef = {
  title: string;
  lead: string;
  points?: string[];
  note?: string; // callout, e.g. feature arrives in a later phase
};

const later = (what: string) =>
  `${what} will be available once the student portal launches. Placeholder page.`;

// Placeholder content. Replace with real institutional content.
export const pages: Record<string, PageDef> = {
  // About
  "/about": { title: "About Us", lead: "Northfield College has served learners for decades with a focus on rigorous academics and character.", points: ["Founded as a community institution", "Accredited programs across multiple disciplines", "A diverse and supportive campus"] },
  "/about/principal-message": { title: "Principal's Message", lead: "A message from the head of the institution to students, parents and partners.", points: ["Our commitment to quality", "Our commitment to every student"] },
  "/about/mission-vision": { title: "Mission & Vision", lead: "What we stand for and where we are headed.", points: ["Mission: provide accessible, high-quality education", "Vision: be a leading centre of learning and research", "Values: integrity, inclusion, curiosity, service"] },
  "/about/administration": { title: "Administration", lead: "The governing body and leadership team.", points: ["Governing Council", "Principal's Office", "Registrar", "Controller of Examinations"] },
  "/about/faculty-staff": { title: "Faculty & Staff", lead: "Meet the people who teach and support our students.", points: ["Faculty profiles by department", "Administrative and support staff"] },
  "/about/infrastructure": { title: "Infrastructure", lead: "Modern, accessible and secure campus infrastructure.", points: ["Smart classrooms", "Laboratories", "Auditorium", "Wi-Fi enabled campus"] },
  "/about/achievements": { title: "Achievements", lead: "Recognition earned by our students, faculty and institution.", points: ["University ranks", "Sports and cultural awards", "Research publications"] },
  // Academics
  "/academics/results": { title: "Results", lead: "Examination results are published to each student privately.", points: ["Sign in to the student portal to see your marks", "Results are entered after offline evaluation", "Apply for revaluation at the examination office within ten days"] },
  "/academics/calendar": { title: "Academic Calendar", lead: "Important academic dates for the session.", points: ["Semester start and end", "Examination windows", "Holidays and breaks"] },
  "/academics/examination": { title: "Examination", lead: "Examination schedules, rules and notices.", points: ["Date sheets", "Exam guidelines", "Revaluation procedure"] },
  "/academics/study-materials": { title: "Study Materials", lead: "Notes, PDFs and learning resources.", note: later("Study material downloads") },
  "/academics/library": { title: "Library", lead: "Books, journals and digital resources.", points: ["Opening hours", "Membership and borrowing rules", "E-resources and journals"] },
  // Admissions
  "/admissions": { title: "Admissions", lead: "Admission to Northfield College is processed in person at the admissions office.", points: ["Collect and submit the form at the admissions office", "Check eligibility, documents and dates on these pages", "Selected candidates appear on the Merit List by application number", "Questions? Use the Admission Enquiry form"] },
  "/admissions/guidelines": { title: "Admission Guidelines", lead: "Rules and instructions for applicants.", points: ["Eligibility criteria", "Reservation policy", "Selection process"] },
  "/admissions/documents": { title: "Required Documents", lead: "Checklist of documents needed at admission.", points: ["Previous marksheets", "Identity proof", "Passport-size photographs", "Transfer certificate"] },
  "/admissions/entrance-exam": { title: "Entrance Examination", lead: "Entrance exam pattern, dates and preparation.", points: ["Exam pattern", "Important dates", "Admit card"] },
  "/admissions/fees": { title: "Fee Structure", lead: "Course-wise fee details.", points: ["Tuition fee", "Examination fee", "Hostel and transport (optional)"], note: "Placeholder: real fee tables to be added." },
  "/admissions/scholarships": { title: "Scholarships", lead: "Scholarship schemes and eligibility.", points: ["Merit scholarships", "Need-based aid", "Government schemes"] },
  // Campus
  "/campus/facilities": { title: "Facilities", lead: "Library, labs, sports, hostel and transport.", points: ["Library", "Laboratories", "Sports complex", "Hostel", "Transport", "Cafeteria"] },
  "/campus/clubs": { title: "Clubs & Societies", lead: "Student clubs and extracurricular activities.", points: ["Cultural", "Technical", "Sports", "Community service"] },
  "/campus/student-support": { title: "Student Support", lead: "Counselling and student assistance.", points: ["Counselling cell", "Career guidance", "Grievance cell"] },
  "/campus/internships": { title: "Internship Opportunities", lead: "Internships with partner organisations.", points: ["Summer internships", "Industry projects"] },
  "/campus/attendance": { title: "Attendance Policy", lead: "Attendance requirements and rules.", points: ["Minimum attendance requirement", "Leave and condonation process"] },
  // News, events, placements, alumni
  "/faqs": { title: "Frequently Asked Questions", lead: "Quick answers to common questions.", points: ["How do I apply?", "What documents are required?", "How are fees paid?", "Who do I contact for help?"] },
  // Legal & utility
  "/legal/privacy": { title: "Privacy Policy", lead: "How we collect, use and protect personal data.", points: ["Data we collect", "How it is used", "Your rights"] },
  "/legal/terms": { title: "Terms & Conditions", lead: "Terms of use for this website and its services." },
  "/legal/refund": { title: "Refund Policy", lead: "Conditions for fee refunds and cancellations." },
  "/legal/disclaimer": { title: "Disclaimer", lead: "Information on this site is provided in good faith and may change." },
  "/legal/accessibility": { title: "Accessibility Statement", lead: "We aim to meet WCAG 2.2 AA. Contact us if you face barriers." },
  "/legal/grievance": { title: "Grievance Redressal", lead: "How to raise a grievance and how it is handled." },
  "/legal/anti-ragging": { title: "Anti-Ragging Policy", lead: "Ragging is prohibited. Report incidents to the anti-ragging committee." },
  "/legal/icc": { title: "Internal Complaints Committee (ICC)", lead: "Committee for the prevention of sexual harassment." },
  "/legal/mandatory-disclosure": { title: "Mandatory Disclosure", lead: "Regulatory disclosures and approvals." },
};
