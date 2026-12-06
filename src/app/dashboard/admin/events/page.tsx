import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { fmtDateTime } from "@/lib/format";
import { createEventAction, deleteEventAction } from "./actions";

export default async function AdminEvents() {
  await requireRole("ADMIN");
  const events = await db.event.findMany({ orderBy: { startsAt: "desc" }, take: 100 });
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl">Events</h1>
        <p className="text-sm text-muted">Times are shown and entered in UTC.</p>
        <ul className="mt-4 divide-y divide-line rounded border border-line text-sm">
          {events.length === 0 && <li className="p-4 text-muted">No events yet.</li>}
          {events.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 p-4">
              <span>
                <span className="font-medium">{e.title}</span>
                <span className="block text-xs text-muted">{e.venue} - {fmtDateTime(e.startsAt)}</span>
              </span>
              <form action={deleteEventAction}>
                <input type="hidden" name="id" value={e.id} />
                <button className="rounded border border-line px-3 py-1 text-xs hover:bg-surface">Delete</button>
              </form>
            </li>
          ))}
        </ul>
      </div>
      <div className="h-fit rounded border border-line p-4">
        <h2 className="mb-3 !text-lg">Add event</h2>
        <ActionForm
          action={createEventAction}
          submit="Add event"
          fields={[
            { name: "title", label: "Title" },
            { name: "description", label: "Description", type: "textarea" },
            { name: "venue", label: "Venue" },
            { name: "startsAt", label: "Starts (UTC)", type: "datetime-local" },
          ]}
        />
      </div>
    </section>
  );
}
