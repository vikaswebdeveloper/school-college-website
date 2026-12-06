// Demo data for presentations. Fictional people and organisations only.
// Usage:  npm run seed            (fails if demo data or departments already exist)
//         npm run seed -- --reset (removes the demo data this script made, then seeds again)
// Safety: refuses to run in production. Seeded users get a random, unknown password,
// so nobody can log in as them. Real accounts are created by an admin.
import { createRequire } from "node:module";
import { randomBytes, randomUUID } from "node:crypto";

const require = createRequire(import.meta.url);
require("dotenv").config({ path: ".env.local", quiet: true });
const { Client } = require("pg");
const { hash } = require("@node-rs/argon2");

if (process.env.NODE_ENV === "production" || /^https:\/\/(?!localhost)/.test(process.env.APP_URL ?? "")) {
  console.error("Refusing to seed: this looks like a production environment.");
  process.exit(1);
}

const DOMAIN = "seed.northfield.example";
const reset = process.argv.includes("--reset");

// Small deterministic random generator so every run gives the same data.
let state = 20261206;
const rnd = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const id = () => randomUUID().replace(/-/g, "").slice(0, 25);

const firstNames = ["Aarav", "Vihaan", "Aditya", "Arjun", "Rohan", "Karan", "Ishaan", "Kabir", "Dev", "Nikhil", "Ananya", "Diya", "Meera", "Riya", "Saanvi", "Kavya", "Neha", "Pooja", "Isha", "Tara", "Rahul", "Sahil", "Manav", "Yash", "Priya", "Sneha", "Anika", "Naina", "Veer", "Zoya"];
const lastNames = ["Sharma", "Verma", "Iyer", "Nair", "Reddy", "Gupta", "Mehta", "Kapoor", "Singh", "Patel", "Joshi", "Bose", "Das", "Khan", "Menon", "Rao", "Banerjee", "Chopra", "Malhotra", "Pillai"];
const person = (n) => `${firstNames[n % firstNames.length]} ${lastNames[(n * 7 + Math.floor(n / 30)) % lastNames.length]}`;

const departments = [
  ["CSA", "Computer Science and Applications", ["Programming Fundamentals", "Data Structures", "Database Systems", "Computer Networks", "Operating Systems", "Web Technologies"]],
  ["MGT", "Management Studies", ["Principles of Management", "Marketing Management", "Financial Management", "Human Resource Management", "Business Analytics", "Operations Management"]],
  ["COM", "Commerce", ["Financial Accounting", "Business Law", "Corporate Accounting", "Cost Accounting", "Income Tax Law", "Auditing"]],
  ["PHY", "Physical Sciences", ["Mechanics", "Electricity and Magnetism", "Organic Chemistry", "Inorganic Chemistry", "Thermodynamics", "Optics"]],
  ["LIF", "Life Sciences", ["Cell Biology", "Genetics", "Microbiology", "Biochemistry", "Ecology", "Physiology"]],
  ["ENG", "English and Humanities", ["British Literature", "Communication Skills", "Linguistics", "Modern Poetry", "World History", "Philosophy"]],
  ["ECO", "Economics and Social Sciences", ["Microeconomics", "Macroeconomics", "Sociology", "Political Science", "Public Policy", "Development Economics"]],
  ["MAT", "Mathematics and Statistics", ["Calculus", "Linear Algebra", "Probability", "Statistical Inference", "Discrete Mathematics", "Numerical Methods"]],
];

// [code, name, department, semesters]
const courses = [
  ["BCA", "Bachelor of Computer Applications", "CSA", 6],
  ["BSC-CS", "B.Sc Computer Science", "CSA", 6],
  ["MCA", "Master of Computer Applications", "CSA", 4],
  ["BBA", "Bachelor of Business Administration", "MGT", 6],
  ["MBA", "Master of Business Administration", "MGT", 4],
  ["BCOM", "Bachelor of Commerce", "COM", 6],
  ["BCOM-H", "B.Com Honours", "COM", 6],
  ["MCOM", "Master of Commerce", "COM", 4],
  ["BSC-PHY", "B.Sc Physics", "PHY", 6],
  ["BSC-CHE", "B.Sc Chemistry", "PHY", 6],
  ["MSC-PHY", "M.Sc Physics", "PHY", 4],
  ["BSC-BIO", "B.Sc Biology", "LIF", 6],
  ["MSC-MIC", "M.Sc Microbiology", "LIF", 4],
  ["BA-ENG", "B.A English", "ENG", 6],
  ["MA-ENG", "M.A English", "ENG", 4],
  ["BA-ECO", "B.A Economics", "ECO", 6],
  ["MA-ECO", "M.A Economics", "ECO", 4],
  ["BA-SOC", "B.A Sociology", "ECO", 6],
  ["BSC-MAT", "B.Sc Mathematics", "MAT", 6],
  ["MSC-STA", "M.Sc Statistics", "MAT", 4],
];

const monthStart = (y, m) => new Date(Date.UTC(y, m, 1));
const now = new Date();
const ago = (days) => new Date(now.getTime() - days * 86400000);
const ahead = (days) => new Date(now.getTime() + days * 86400000);

const client = new Client({ connectionString: process.env.DATABASE_URL });

// Insert many rows with one parameterised statement per batch.
async function insert(table, cols, rows, conflict = "") {
  if (rows.length === 0) return;
  const per = Math.max(1, Math.floor(30000 / cols.length));
  for (let i = 0; i < rows.length; i += per) {
    const chunk = rows.slice(i, i + per);
    const params = [];
    const tuples = chunk.map((r) => `(${r.map((v) => (params.push(v), `$${params.length}`)).join(",")})`);
    const sql = `insert into "${table}" (${cols.map((c) => `"${c}"`).join(",")}) values ${tuples.join(",")} ${conflict}`;
    await client.query(sql, params);
  }
}

async function removeDemoData() {
  const q = (s, a) => client.query(s, a);
  await q(`delete from "User" where email like $1`, [`%@${DOMAIN}`]);
  await q(`delete from "AdmissionRecord" where reference like 'DEMO-%'`);
  await q(`delete from "Notice" where title like '[Demo] %'`);
  await q(`delete from "Event" where title like '[Demo] %'`);
  await q(`delete from "AlumniProfile" where name like '% (demo)'`);
  await q(`delete from "PlacementRecord" where company like '% (demo)'`);
  await q(`delete from "Subject" where "courseId" in (select id from "Course" where code = any($1))`, [courses.map((c) => c[0])]);
  await q(`delete from "Course" where code = any($1)`, [courses.map((c) => c[0])]);
  await q(`delete from "Department" where code = any($1)`, [departments.map((d) => d[0])]);
}

async function main() {
  await client.connect();
  try {
    await client.query("begin"); // all or nothing
    if (reset) {
      await removeDemoData();
      console.log("Removed earlier demo data.");
    } else {
      const { rows } = await client.query(`select count(*)::int as n from "Department" where code = any($1)`, [departments.map((d) => d[0])]);
      if (rows[0].n > 0) {
        console.error("Demo data already exists. Run with --reset to replace it.");
        process.exit(1);
      }
    }

    // Unknown to everyone: 32 random bytes hashed with Argon2id. Demo users cannot sign in.
    const unusable = await hash(randomBytes(32).toString("hex"));

    // Departments, courses, subjects
    const deptId = new Map();
    await insert("Department", ["id", "code", "name"], departments.map(([code, name]) => {
      const d = id();
      deptId.set(code, d);
      return [d, code, name];
    }));

    const courseRows = [];
    const courseInfo = [];
    for (const [code, name, dept, sems] of courses) {
      const cid = id();
      courseRows.push([cid, code, name, deptId.get(dept), sems]);
      courseInfo.push({ id: cid, code, dept, sems });
    }
    await insert("Course", ["id", "code", "name", "departmentId", "semesters"], courseRows);

    // Six subjects per course across the first three semesters.
    const subjectRows = [];
    const subjects = [];
    for (const c of courseInfo) {
      const pool = departments.find((d) => d[0] === c.dept)[2];
      pool.forEach((name, i) => {
        const sid = id();
        const semester = Math.floor(i / 2) + 1;
        const syllabus = [
          `Unit 1: Introduction to ${name}`,
          "Unit 2: Core concepts and terminology",
          "Unit 3: Methods and techniques",
          "Unit 4: Problem solving and practice",
          "Unit 5: Applications and case studies",
        ].join("\n");
        subjectRows.push([sid, `${c.code}-${i + 1}0${semester}`, name, c.id, semester, int(3, 4), syllabus]);
        subjects.push({ id: sid, courseId: c.id, dept: c.dept, name, semester });
      });
    }
    await insert("Subject", ["id", "code", "name", "courseId", "semester", "credits", "syllabus"], subjectRows);

    // Weekly timetable: four periods a day, Monday to Friday, for semesters 1 to 3.
    const periods = [["09:00", "09:50"], ["10:00", "10:50"], ["11:10", "12:00"], ["12:10", "13:00"]];
    const slotRows = [];
    for (const c of courseInfo) {
      for (let semester = 1; semester <= 3; semester++) {
        const subs = subjects.filter((x) => x.courseId === c.id && x.semester === semester);
        for (let day = 1; day <= 5; day++) {
          periods.forEach(([start, end], p) => {
            const sub = subs[(day + p) % subs.length];
            slotRows.push([id(), c.id, semester, day, start, end, sub.id, `Room ${100 + semester * 10 + ((day + p) % 6)}`]);
          });
        }
      }
    }
    await insert("TimetableSlot", ["id", "courseId", "semester", "day", "startTime", "endTime", "subjectId", "room"], slotRows);

    // Faculty: 30 people, each teaching a few subjects of their department.
    const designations = ["Professor", "Associate Professor", "Assistant Professor", "Assistant Professor"];
    const faculty = [];
    for (let i = 0; i < 30; i++) {
      const dept = departments[i % departments.length][0];
      faculty.push({ id: id(), dept, name: `Dr. ${person(i + 3)}`, email: `faculty${String(i + 1).padStart(2, "0")}@${DOMAIN}`, designation: pick(designations) });
    }
    const t0 = new Date();
    await insert("User", ["id", "email", "name", "passwordHash", "role", "emailVerifiedAt", "designation", "updatedAt"],
      faculty.map((f) => [f.id, f.email, f.name, unusable, "FACULTY", t0, f.designation, t0]));

    const assignRows = [];
    const byDept = new Map();
    for (const f of faculty) byDept.set(f.dept, [...(byDept.get(f.dept) ?? []), f]);
    const teacherOf = new Map();
    subjects.forEach((s, i) => {
      const team = byDept.get(s.dept);
      const t = team[i % team.length];
      teacherOf.set(s.id, t.id);
      assignRows.push([id(), t.id, s.id]);
    });
    await insert("SubjectAssignment", ["id", "userId", "subjectId"], assignRows, `on conflict do nothing`);

    // Students: 150 across courses, semesters 1 to 3.
    const students = [];
    for (let i = 0; i < 150; i++) {
      const c = courseInfo[i % courseInfo.length];
      const semester = (i % 3) + 1;
      students.push({
        id: id(),
        name: person(i + 11),
        email: `student${String(i + 1).padStart(3, "0")}@${DOMAIN}`,
        rollNo: `NC26-${c.code}-${String(i + 1).padStart(3, "0")}`,
        course: c,
        semester,
      });
    }
    await insert("User", ["id", "email", "name", "passwordHash", "role", "emailVerifiedAt", "rollNo", "updatedAt"],
      students.map((s) => [s.id, s.email, s.name, unusable, "STUDENT", t0, s.rollNo, t0]));
    await insert("Enrolment", ["id", "userId", "courseId", "semester"], students.map((s) => [id(), s.id, s.course.id, s.semester]));

    // Attendance: last 12 full months for each student's current semester subjects.
    const attRows = [];
    for (const s of students) {
      const subs = subjects.filter((x) => x.courseId === s.course.id && x.semester === s.semester);
      const base = int(62, 96); // each student has a typical attendance level
      for (const sub of subs) {
        for (let k = 12; k >= 1; k--) {
          const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1));
          const held = int(14, 22);
          const attended = Math.max(0, Math.min(held, Math.round((held * (base + int(-8, 8))) / 100)));
          attRows.push([id(), s.id, sub.id, d, held, attended, teacherOf.get(sub.id), t0]);
        }
      }
    }
    await insert("AttendanceRecord", ["id", "studentId", "subjectId", "month", "held", "attended", "enteredById", "updatedAt"], attRows);

    // Results for last year's end semester exams.
    const resultRows = [];
    const resultYear = now.getUTCFullYear() - 1;
    for (const s of students) {
      const subs = subjects.filter((x) => x.courseId === s.course.id && x.semester === s.semester);
      const ability = int(45, 88);
      for (const sub of subs) {
        resultRows.push([id(), s.id, sub.id, s.semester, resultYear, Math.max(18, Math.min(99, ability + int(-14, 12))), 100]);
      }
    }
    await insert("ExamResult", ["id", "studentId", "subjectId", "semester", "year", "marks", "maxMarks"], resultRows);

    // Previous year question papers: three recent years per subject (files are added later).
    const paperRows = [];
    for (const sub of subjects) {
      for (let y = resultYear - 2; y <= resultYear; y++) paperRows.push([id(), sub.id, y, "End semester"]);
    }
    await insert("QuestionPaper", ["id", "subjectId", "year", "exam"], paperRows);

    // Study materials and assignments with a few submissions.
    const matRows = [];
    const asgRows = [];
    const asgInfo = [];
    subjects.slice(0, 60).forEach((sub, i) => {
      const t = teacherOf.get(sub.id);
      matRows.push([id(), sub.id, t, `${sub.name}: lecture notes`, "Summary notes for the semester.", null]);
      if (i % 2 === 0) {
        const aid = id();
        asgRows.push([aid, sub.id, t, `${sub.name}: assignment 1`, "Answer all questions in your own words. Hand in on paper to your teacher.", i % 4 === 0 ? ago(10) : ahead(14), 20]);
        asgInfo.push({ id: aid, sub });
      }
    });
    await insert("Material", ["id", "subjectId", "authorId", "title", "description", "url"], matRows);
    await insert("Assignment", ["id", "subjectId", "authorId", "title", "instructions", "dueAt", "maxMarks"], asgRows);
    const subRows = [];
    for (const a of asgInfo) {
      const enrolled = students.filter((s) => s.course.id === a.sub.courseId && s.semester === a.sub.semester).slice(0, 4);
      for (const s of enrolled) {
        const graded = rnd() > 0.4;
        subRows.push([id(), a.id, s.id, "Submitted answers.", graded ? int(10, 20) : null, graded ? "Good effort." : null, graded ? new Date() : null]);
      }
    }
    await insert("Submission", ["id", "assignmentId", "studentId", "text", "marks", "feedback", "gradedAt"], subRows);

    // Admission records (entered offline by staff): 60 demo applicants, merit list published for some.
    const statuses = ["APPLIED", "SHORTLISTED", "SELECTED", "WAITLISTED", "REJECTED", "ADMITTED"];
    const admRows = [];
    const programs = courses.slice(0, 8).map((c) => c[1]);
    for (let i = 0; i < 60; i++) {
      const status = statuses[i % statuses.length];
      const published = ["SELECTED", "WAITLISTED", "ADMITTED", "SHORTLISTED"].includes(status);
      admRows.push([id(), `DEMO-${String(i + 1).padStart(4, "0")}`, person(i + 40), null, null, programs[i % programs.length], status, published ? i + 1 : null, published ? ago(20) : null, null, t0]);
    }
    await insert("AdmissionRecord", ["id", "reference", "fullName", "email", "phone", "program", "status", "meritRank", "meritPublishedAt", "remarks", "updatedAt"], admRows);

    // Notices and news
    const notices = [
      ["EXAM", "[Demo] End semester examination schedule released", "The date sheet for the end semester examinations is now available.", "Students should collect their admit cards from the examination office one week before the first paper.", true, 3],
      ["NOTICE", "[Demo] Fee submission last date extended", "The last date for fee submission at the accounts office is extended.", "Fees are paid in person at the accounts office. No online payment is available.", false, 6],
      ["CIRCULAR", "[Demo] Library timings during examinations", "The library will remain open until 8 pm during the examination period.", "Students must carry their identity cards.", false, 9],
      ["NEWS", "[Demo] Our students win the inter-college debate", "A team from the English department took first place at the regional debate.", "The team defeated twelve colleges across the region.", false, 12],
      ["NEWS", "[Demo] New computer laboratory opens", "A laboratory with 60 new systems has opened for students.", "The laboratory is open from 9 am to 5 pm on working days.", false, 18],
      ["NOTICE", "[Demo] Scholarship applications open", "Applications for merit scholarships are open until the end of the month.", "Collect the form from the office and submit it with your documents.", true, 21],
      ["CIRCULAR", "[Demo] Holiday notice", "The college will remain closed on the upcoming public holiday.", "Regular classes resume the next working day.", false, 25],
      ["NEWS", "[Demo] Annual sports meet concludes", "Over 400 students took part in the three day sports meet.", "The overall trophy was won by the Commerce department.", false, 30],
      ["EXAM", "[Demo] Revaluation applications", "Students may apply for revaluation within ten days of result declaration.", "Apply at the examination office with the receipt of the original result.", false, 34],
      ["NEWS", "[Demo] Guest lecture on data science", "An industry speaker met students of the computer science and mathematics departments.", "The session covered career paths and projects.", false, 40],
      ["NOTICE", "[Demo] Admission counselling dates", "Counselling for shortlisted candidates will be held at the college.", "Candidates should bring original documents for verification.", false, 45],
      ["CIRCULAR", "[Demo] Anti-ragging reminder", "The anti-ragging policy is strictly enforced on campus.", "Report any incident to the grievance committee.", false, 52],
    ];
    await insert("Notice", ["id", "kind", "title", "summary", "body", "pinned", "publishedAt"], notices.map((n) => [id(), n[0], n[1], n[2], n[3], n[4], ago(n[5])]));

    const events = [
      ["[Demo] Annual cultural festival", "Three days of music, dance, drama and art.", "Main auditorium", 15],
      ["[Demo] Career fair", "Meet recruiters and attend resume workshops.", "Seminar hall", 24],
      ["[Demo] Science exhibition", "Student projects from all science departments.", "Science block", 32],
      ["[Demo] Alumni meet", "An evening with graduates from the past decade.", "Open air theatre", 45],
      ["[Demo] Blood donation camp", "Organised with the local hospital.", "Sports ground", 10],
      ["[Demo] Inter-department quiz", "Teams of three compete in the final round.", "Room 204", 18],
      ["[Demo] Convocation", "Degrees awarded to the graduating batch.", "Main auditorium", 60],
      ["[Demo] Poetry reading evening", "Open mic hosted by the English department.", "Library lawn", 27],
    ];
    await insert("Event", ["id", "title", "description", "venue", "startsAt", "endsAt"], events.map((e) => [id(), e[0], e[1], e[2], ahead(e[3]), ahead(e[3] + 1)]));

    // Placements
    const companies = ["Orbit Systems", "Brightpath Finance", "Lumen Analytics", "Harbor Logistics", "Cedar Health", "Quanta Retail", "Pioneer Media", "Vertex Consulting"];
    const placeRows = [];
    for (const c of companies) {
      for (let y = resultYear - 2; y <= resultYear; y++) {
        placeRows.push([id(), `${c} (demo)`, y, int(4, 28), (rnd() * 8 + 3).toFixed(2), pick(["Analyst, Associate", "Engineer, Trainee", "Executive, Associate", "Officer, Trainee"])]);
      }
    }
    await insert("PlacementRecord", ["id", "company", "year", "hired", "topPackage", "roles"], placeRows);

    const alumni = [
      ["Meera Kapoor (demo)", 2016, "MBA", "Product Manager", "Orbit Systems", "The faculty taught me to ask better questions."],
      ["Rohan Iyer (demo)", 2014, "BCA", "Engineering Lead", "Lumen Analytics", "Small classes meant real mentoring."],
      ["Ananya Nair (demo)", 2018, "B.Com", "Chartered Accountant", "Brightpath Finance", "The commerce department built my foundation."],
      ["Karan Mehta (demo)", 2012, "M.Sc Physics", "Research Scientist", "Vertex Consulting", "The labs were years ahead of their time."],
      ["Diya Reddy (demo)", 2019, "B.A English", "Editor", "Pioneer Media", "Debating here gave me my voice."],
      ["Arjun Das (demo)", 2015, "MCA", "Solutions Architect", "Cedar Health", "I still use what I learned in the database course."],
      ["Isha Menon (demo)", 2017, "B.Sc Biology", "Clinical Researcher", "Cedar Health", "Field projects shaped my career."],
      ["Vihaan Rao (demo)", 2013, "BBA", "Operations Head", "Harbor Logistics", "Group work here prepared me for leadership."],
    ];
    await insert("AlumniProfile", ["id", "name", "batch", "program", "role", "company", "quote"], alumni.map((a) => [id(), ...a]));

    await client.query("commit");
    console.log(`Seeded: ${departments.length} departments, ${courses.length} courses, ${subjects.length} subjects, ${faculty.length} faculty, ${students.length} students, ${attRows.length} attendance rows, ${resultRows.length} results, ${paperRows.length} papers.`);
    console.log(`Demo accounts use @${DOMAIN} and cannot sign in.`);
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});
