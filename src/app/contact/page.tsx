import type { Metadata } from "next";
import ContactForm from "./ContactForm";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Contact Us" };

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <h1 className="text-3xl font-semibold text-brand">Contact Us</h1>
          <p className="mt-2 text-muted">We usually reply within two working days.</p>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-2">
        <address className="space-y-2 text-sm not-italic">
          <p className="font-semibold text-brand">{site.name}</p>
          <p>{site.address}</p>
          <p>Phone: {site.phone}</p>
          <p>Email: {site.email}</p>
        </address>
        <ContactForm />
      </section>
    </>
  );
}
