import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().startsWith("postgres"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  // Mail (Mailjet SMTP). Without SMTP_HOST, development prints emails to the server log.
  MAIL_FROM: z.string().default("no-reply@example.edu"),
  CONTACT_TO: z.string().optional().default(""), // inbox for contact and enquiry notices; falls back to MAIL_FROM
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASSWORD: z.string().optional().default(""),
});

let cached: z.infer<typeof schema> | undefined;

/** Validated server env. Throws a clear error (without values) if misconfigured. */
export function env() {
  if (!cached) {
    const r = schema.safeParse(process.env);
    if (!r.success) {
      const names = r.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Invalid environment configuration: ${names}`);
    }
    cached = r.data;
  }
  return cached;
}
