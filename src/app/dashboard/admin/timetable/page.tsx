import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { DAYS, dayName } from "@/lib/timetable";
import { addSlotAction, deleteSlotAction } from "./actions";

export default async function AdminTimetable({ searchParams }: { searchParams: Promise<{ course?: string; semester?: string }> }) {
  await requireRole("ADMIN");
  const q = await searchParams;
  const courses = await db.course.findMany({ select: { id: true, code: true, name: true, semesters: true }, orderBy: { name: "asc" } });
  const course = courses.find((c) => c.id === q.course);
  const semester = /^\d{1,2}$/.test(q.semester ?? "") ? Number(q.semester) : 1;
  const [slots, subjects] = course
    ? await Promise.all([
        db.timetableSlot.findMany({ where: { courseId: course.id, semester }, include: { subject: { select: { code: true, name: true } } }, orderBy: [{ day: "asc" }, { startTime: "asc" }], take: 100 }),
        db.subject.findMany({ where: { courseId: course.id, semester }, select: { id: true, code: true, name: true }, orderBy: { name: "asc" } }),
      ])
    : [[], []];
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl">Time table</h1>
        <form className="mt-4 flex flex-wrap items-end gap-3">
          <div className="grow">
            <label htmlFor="course" className="text-sm font-medium">Programme</label>
            <select id="course" name="course" defaultValue={course?.id ?? ""} className="mt-1 w-full rounded border border-line px-3 py-2">
              <option value="" disabled>Select a programme</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="semester" className="text-sm font-medium">Semester</label>
            <input id="semester" name="semester" type="number" min={1} max={12} defaultValue={semester} className="mt-1 w-24 rounded border border-line px-3 py-2" />
          </div>
          <button className="rounded border border-line px-4 py-2 hover:bg-surface">Show</button>
        </form>
        {course && (
          <ul className="mt-6 divide-y divide-line rounded border border-line text-sm">
            {slots.length === 0 && <li className="p-4 text-muted">No classes scheduled yet.</li>}
            {slots.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 p-4">
                <span>
                  <span className="font-medium">{dayName(s.day)} {s.startTime} - {s.endTime}</span>
                  <span className="block text-xs text-muted">{s.subject.code} {s.subject.name}, {s.room}</span>
                </span>
                <form action={deleteSlotAction}>
                  <input type="hidden" name="id" value={s.id} />
                  <button className="rounded border border-line px-3 py-1 text-xs hover:bg-surface">Delete</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="h-fit rounded border border-line p-4">
        <h2 className="mb-3 !text-lg">Add a class</h2>
        {!course ? <p className="text-sm text-muted">Choose a programme first.</p> : subjects.length === 0 ? <p className="text-sm text-muted">This semester has no subjects yet.</p> : (
          <ActionForm
            action={addSlotAction}
            submit="Add class"
            hidden={{ courseId: course.id, semester: String(semester) }}
            fields={[
              { name: "day", label: "Day", type: "select", options: DAYS.map((d, i) => ({ value: String(i + 1), label: d })) },
              { name: "startTime", label: "Starts (24 hour)", defaultValue: "09:00" },
              { name: "endTime", label: "Ends (24 hour)", defaultValue: "09:50" },
              { name: "subjectId", label: "Subject", type: "select", options: subjects.map((s) => ({ value: s.id, label: `${s.code} ${s.name}` })) },
              { name: "room", label: "Room" },
            ]}
          />
        )}
      </div>
    </section>
  );
}
