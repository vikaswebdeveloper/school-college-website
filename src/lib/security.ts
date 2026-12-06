import { z } from "zod";

/** Strip control characters (keeps \n and \t) and trim. */
export const clean = (s: string) =>
  s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

const text = (min: number, max: number) =>
  z.string().transform(clean).pipe(z.string().min(min).max(max));

export const contactSchema = z
  .object({
    name: text(2, 80),
    email: z.string().transform(clean).pipe(z.string().email().max(120)),
    subject: text(3, 120),
    message: text(10, 2000),
    // Honeypot: real users leave this empty.
    // The route silently drops submissions where this is filled in.
    website: z.string().max(200).optional().default(""),
  })
  .strict();

export type ContactInput = z.infer<typeof contactSchema>;

type Bucket = { count: number; resetAt: number };

/**
 * Fixed-window in-memory rate limiter.
 * NOTE: per-process only. For multi-instance production use a shared store
 * (e.g. Redis) behind the same interface.
 */
export function createRateLimiter(limit: number, windowMs: number, maxKeys = 10_000) {
  const buckets = new Map<string, Bucket>();
  return function check(key: string, now = Date.now()) {
    if (buckets.size > maxKeys) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
      if (buckets.size > maxKeys) buckets.clear(); // hard cap against memory exhaustion
    }
    const b = buckets.get(key);
    if (!b || b.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { ok: true, retryAfter: 0 };
    }
    b.count += 1;
    return b.count <= limit
      ? { ok: true, retryAfter: 0 }
      : { ok: false, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
  };
}

/** True when the request's Origin matches the Host (basic CSRF defence for JSON APIs). */
export function isSameOrigin(origin: string | null, host: string | null): boolean {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
