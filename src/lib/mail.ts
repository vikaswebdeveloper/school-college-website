import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/lib/env";

type Mail = { to: string; subject: string; text: string; replyTo?: string };

// Header values must never contain line breaks (header injection).
const NO_BREAKS = /[\r\n\u0085\u2028\u2029]/;
const guard = (label: string, v: string) => {
  if (NO_BREAKS.test(v)) throw new Error(`Invalid ${label}`);
};

let transport: Transporter | undefined;
function smtp() {
  const e = env();
  transport ??= nodemailer.createTransport({
    host: e.SMTP_HOST,
    port: e.SMTP_PORT,
    secure: e.SMTP_PORT === 465, // implicit TLS on 465
    requireTLS: e.SMTP_PORT !== 465, // otherwise insist on STARTTLS, never send in clear
    auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASSWORD } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transport;
}

/** Address that receives contact messages and enquiry notices. */
export const inboxAddress = () => env().CONTACT_TO || env().MAIL_FROM;

/**
 * Send a plain text email (Mailjet SMTP). Plain text only: no HTML means no HTML injection.
 * Without SMTP_HOST, development prints to the server log and production logs an error.
 */
export async function sendMail(m: Mail) {
  guard("recipient", m.to);
  guard("subject", m.subject);
  if (m.replyTo) guard("reply-to", m.replyTo);
  const e = env();
  if (e.SMTP_HOST) {
    await smtp().sendMail({ from: e.MAIL_FROM, to: m.to, subject: m.subject, text: m.text, replyTo: m.replyTo });
    return;
  }
  if (process.env.NODE_ENV === "production") {
    console.error("Email not sent: no mail transport configured");
    return;
  }
  console.info(`\n--- DEV EMAIL ---\nTo: ${m.to}\nSubject: ${m.subject}\n\n${m.text}\n-----------------\n`);
}

/** Best effort: a mail failure must never break the action that triggered it. Never logs addresses or bodies. */
export async function sendMailQuietly(m: Mail) {
  try {
    await sendMail(m);
    return true;
  } catch (err) {
    console.error("Email failed:", err instanceof Error ? err.name : "unknown");
    return false;
  }
}
