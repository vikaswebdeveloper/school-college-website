import type { Metadata } from "next";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
export const metadata: Metadata = { title: "Events and Activities" };

export default async function EventsPage() {
  const events = await db.event.findMany({ orderBy: { startsAt: "asc" }, take: 100 });
  const cutoff = new Date();
  const upcoming = events.filter((e) => e.startsAt >= cutoff);
  const past = events.filter((e) => e.startsAt < cutoff).reverse();
  const Card = ({ e }: { e: (typeof events)[number] }) => (
    <li className="flex gap-4 rounded-xl border border-line p-4">
      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-brand text-center text-white">
        <span>
          <span className="block font-serif text-2xl leading-none">{e.startsAt.getUTCDate()}</span>
          <span className="block text-xs uppercase tracking-wide text-white/80">{e.startsAt.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}</span>
        </span>
      </div>
      <div>
        <h3 className="text-lg">{e.title}</h3>
        <p className="text-sm text-muted">{e.venue} - {fmtDate(e.startsAt)}</p>
        <p className="mt-1 text-sm">{e.description}</p>
      </div>
    </li>
  );
  return (
    <>
      <PageHeader title="Events and Activities" lead="Festivals, talks, fairs and everything happening on campus." crumbs={[{ label: "Events" }]} />
      <Section>
        <h2>Upcoming</h2>
        {upcoming.length === 0 ? <p className="mt-3 text-muted">No upcoming events.</p> : (
          <ul className="mt-5 grid gap-4 md:grid-cols-2">{upcoming.map((e) => <Card key={e.id} e={e} />)}</ul>
        )}
        {past.length > 0 && (
          <>
            <h2 className="mt-12">Past events</h2>
            <ul className="mt-5 grid gap-4 opacity-80 md:grid-cols-2">{past.map((e) => <Card key={e.id} e={e} />)}</ul>
          </>
        )}
      </Section>
    </>
  );
}
