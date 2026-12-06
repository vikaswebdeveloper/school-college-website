"use server";

import { db } from "@/lib/db";
import { inboxAddress, sendMailQuietly } from "@/lib/mail";
import { createRateLimiter } from "@/lib/security";
import { enquirySchema } from "@/lib/admissions";
import { clientIp } from "@/lib/auth/session";
import { parseForm } from "@/lib/form";

export type FormState = { error?: string; ok?: string };

const enquiryLimit = createRateLimiter(5, 60 * 60 * 1000);

export async function enquiryAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!enquiryLimit(await clientIp()).ok) return { error: "Too many attempts. Please try again later." };
  const p = parseForm(enquirySchema, fd);
  if ("error" in p) return p;
  const { website, ...data } = p.data;
  if (!website) {
    await db.enquiry.create({ data });
    await sendMailQuietly({
      to: inboxAddress(),
      replyTo: data.email,
      subject: "New admission enquiry",
      text: `From: ${data.name} <${data.email}>${data.phone ? `
Phone: ${data.phone}` : ""}${data.program ? `
Programme: ${data.program}` : ""}

${data.message}`,
    });
  } // honeypot hit: pretend success
  return { ok: "Thank you. The admissions office will reply by email." };
}
