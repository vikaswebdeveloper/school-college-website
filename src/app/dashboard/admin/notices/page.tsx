import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { fmtDate } from "@/lib/format";
import { kindLabel } from "@/lib/notice";
import { createNoticeAction, deleteNoticeAction } from "./actions";

export default async function AdminNotices() {
  await requireRole("ADMIN");
  const items = await db.notice.findMany({ orderBy: { publishedAt: "desc" }, take: 100, select: { id: true, kind: true, title: true, pinned: true, publishedAt: true } });
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl">Notices and news</h1>
        <ul className="mt-4 divide-y divide-line rounded border border-line text-sm">
          {items.length === 0 && <li className="p-4 text-muted">Nothing published yet.</li>}
          {items.map((n) => (
            <li key={n.id} className="flex items-center justify-between gap-3 p-4">
              <span>
                <span className="font-medium">{n.title}</span>
                <span className="block text-xs text-muted">{kindLabel.get(n.kind)} - {fmtDate(n.publishedAt)}{n.pinned ? " - pinned" : ""}</span>
              </span>
              <form action={deleteNoticeAction}>
                <input type="hidden" name="id" value={n.id} />
                <button className="rounded border border-line px-3 py-1 text-xs hover:bg-surface">Delete</button>
              </form>
            </li>
          ))}
        </ul>
      </div>
      <div className="h-fit rounded border border-line p-4">
        <h2 className="mb-3 !text-lg">Publish</h2>
        <ActionForm
          action={createNoticeAction}
          submit="Publish"
          fields={[
            { name: "kind", label: "Type", type: "select", options: [{ value: "NOTICE", label: "Notice" }, { value: "NEWS", label: "News" }, { value: "CIRCULAR", label: "Circular" }, { value: "EXAM", label: "Examination" }] },
            { name: "title", label: "Title" },
            { name: "summary", label: "Short summary", type: "textarea" },
            { name: "body", label: "Full text", type: "textarea" },
            { name: "pinned", label: "Pin to top", type: "checkbox", required: false },
          ]}
        />
      </div>
    </section>
  );
}
