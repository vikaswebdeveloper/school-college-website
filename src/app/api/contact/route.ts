import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { inboxAddress, sendMailQuietly } from "@/lib/mail";
import { contactSchema, createRateLimiter, isSameOrigin } from "@/lib/security";

const limiter = createRateLimiter(5, 10 * 60 * 1000); // 5 submissions / 10 min / client
const MAX_BODY = 10_000;

const json = (body: object, status: number, headers: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req.headers.get("origin"), req.headers.get("host"))) {
    return json({ error: "Forbidden" }, 403);
  }
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return json({ error: "Unsupported media type" }, 415);
  }
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_BODY) return json({ error: "Payload too large" }, 413);

  // NOTE: x-forwarded-for is only trustworthy behind a proxy you control.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = limiter(ip);
  if (!rl.ok) return json({ error: "Too many requests" }, 429, { "Retry-After": String(rl.retryAfter) });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: "Payload too large" }, 413);

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const parsed = contactSchema.safeParse(data);
  if (!parsed.success) return json({ error: "Please check the form fields" }, 400);

  // Honeypot tripped: pretend success so bots learn nothing.
  if (parsed.data.website) return json({ ok: true }, 200);

  // Save first so a message is never lost, then notify the college inbox (best effort).
  // Never log message bodies or emails (personal data).
  const { name, email, subject, message } = parsed.data;
  await db.enquiry.create({ data: { source: "CONTACT", name, email, subject, message } });
  await sendMailQuietly({
    to: inboxAddress(),
    replyTo: email,
    subject: `Website message: ${subject}`,
    text: `From: ${name} <${email}>

${message}`,
  });
  return json({ ok: true }, 200);
}
