import { describe, expect, it } from "vitest";
import { clean, contactSchema, createRateLimiter, isSameOrigin } from "@/lib/security";
import { buildCsp } from "@/lib/csp";
import { securityHeaders } from "../next.config";

const valid = { name: "Asha Rao", email: "asha@example.com", subject: "Admissions", message: "When do applications open?" };

describe("contactSchema", () => {
  it("accepts valid input", () => expect(contactSchema.safeParse(valid).success).toBe(true));
  it("rejects bad email", () => expect(contactSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false));
  it("rejects oversize message", () =>
    expect(contactSchema.safeParse({ ...valid, message: "a".repeat(2001) }).success).toBe(false));
  it("rejects unknown keys (mass-assignment)", () =>
    expect(contactSchema.safeParse({ ...valid, role: "admin" }).success).toBe(false));
  it("rejects non-string types (NoSQL-style objects)", () =>
    expect(contactSchema.safeParse({ ...valid, name: { $ne: "" } }).success).toBe(false));
  it("keeps a filled honeypot so the route can silently drop it", () =>
    expect(contactSchema.parse({ ...valid, website: "http://spam" }).website).toBe("http://spam"));
  it("strips control characters", () => expect(clean("a\u0000b\u0007c")).toBe("abc"));
});

describe("rate limiter", () => {
  it("blocks after the limit and resets after the window", () => {
    const rl = createRateLimiter(2, 1000);
    expect(rl("ip", 0).ok).toBe(true);
    expect(rl("ip", 1).ok).toBe(true);
    expect(rl("ip", 2).ok).toBe(false);
    expect(rl("other", 2).ok).toBe(true);
    expect(rl("ip", 1001).ok).toBe(true);
  });
  it("caps memory growth", () => {
    const rl = createRateLimiter(1, 10_000, 5);
    for (let i = 0; i < 50; i++) rl(`k${i}`, 0);
    expect(rl("fresh", 0).ok).toBe(true);
  });
});

describe("isSameOrigin", () => {
  it("matches host", () => expect(isSameOrigin("https://a.edu", "a.edu")).toBe(true));
  it("rejects foreign / missing / malformed origin", () => {
    expect(isSameOrigin("https://evil.com", "a.edu")).toBe(false);
    expect(isSameOrigin(null, "a.edu")).toBe(false);
    expect(isSameOrigin("not a url", "a.edu")).toBe(false);
  });
});

describe("CSP", () => {
  const prod = buildCsp("abc", false);
  it("is strict in production", () => {
    expect(prod).not.toMatch(/unsafe-inline|unsafe-eval/);
    expect(prod).toContain("frame-ancestors 'none'");
    expect(prod).toContain("object-src 'none'");
    expect(prod).toContain("nonce-abc");
  });
});

describe("static security headers", () => {
  const keys = securityHeaders.map((h) => h.key);
  it.each([
    "Strict-Transport-Security",
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy",
    "Permissions-Policy",
    "Cross-Origin-Opener-Policy",
  ])("sets %s", (k) => expect(keys).toContain(k));
});
