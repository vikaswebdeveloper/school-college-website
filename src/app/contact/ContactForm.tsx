"use client";

import { useState } from "react";

type Status = "idle" | "sending" | "ok" | "error" | "limited";

export default function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        form.reset();
        setStatus("ok");
      } else setStatus(res.status === 429 ? "limited" : "error");
    } catch {
      setStatus("error");
    }
  }

  const field = "mt-1 w-full rounded border border-line px-3 py-2";
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
      <div>
        <label htmlFor="name" className="text-sm font-medium">Name</label>
        <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" className={field} />
      </div>
      <div>
        <label htmlFor="email" className="text-sm font-medium">Email</label>
        <input id="email" name="email" type="email" required maxLength={120} autoComplete="email" className={field} />
      </div>
      <div>
        <label htmlFor="subject" className="text-sm font-medium">Subject</label>
        <input id="subject" name="subject" required minLength={3} maxLength={120} className={field} />
      </div>
      <div>
        <label htmlFor="message" className="text-sm font-medium">Message</label>
        <textarea id="message" name="message" required minLength={10} maxLength={2000} rows={5} className={field} />
      </div>
      {/* Honeypot: hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <button
        disabled={status === "sending"}
        className="rounded bg-brand px-5 py-2.5 font-medium text-white hover:bg-brand-dark disabled:opacity-60"
      >
        {status === "sending" ? "Sending…" : "Send message"}
      </button>
      <p role="status" aria-live="polite" className="text-sm">
        {status === "ok" && "Thank you. Your message has been sent."}
        {status === "limited" && "Too many attempts. Please try again later."}
        {status === "error" && "Something went wrong. Please check the fields and try again."}
      </p>
    </form>
  );
}
