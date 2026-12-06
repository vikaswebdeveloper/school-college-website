import { beforeAll, describe, expect, it } from "vitest";
import { emailSchema, loginSchema, passwordSchema } from "@/lib/auth/policy";
import { fakeVerify, hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password policy", () => {
  it.each(["short", "aaaaaaaaaaaa", "password", "x".repeat(129)])("rejects %s", (p) =>
    expect(passwordSchema.safeParse(p).success).toBe(false));
  it("accepts a long passphrase", () =>
    expect(passwordSchema.safeParse("correct horse battery staple").success).toBe(true));
});

describe("email / forms", () => {
  it("normalises email to lowercase", () =>
    expect(emailSchema.parse("  Asha@Example.COM ")).toBe("asha@example.com"));
  it("login rejects non-string payloads", () =>
    expect(loginSchema.safeParse({ email: { $gt: "" }, password: "x" }).success).toBe(false));
});

describe("argon2id hashing", () => {
  let h: string;
  beforeAll(async () => { h = await hashPassword("correct horse battery staple"); });
  it("uses argon2id and never stores plaintext", () => {
    expect(h).toMatch(/^\$argon2id\$/);
    expect(h).not.toContain("correct horse");
  });
  it("verifies right password and rejects wrong / garbage hash", async () => {
    expect(await verifyPassword(h, "correct horse battery staple")).toBe(true);
    expect(await verifyPassword(h, "wrong password here")).toBe(false);
    expect(await verifyPassword("not-a-hash", "x")).toBe(false);
  });
  it("fakeVerify resolves without throwing", async () => {
    await expect(fakeVerify("anything")).resolves.toBeUndefined();
  });
  it("salts: same password hashes differently", async () =>
    expect(await hashPassword("correct horse battery staple")).not.toBe(h));
});

describe("token hashing", () => {
  it("is keyed, deterministic and does not reveal the token", async () => {
    process.env.DATABASE_URL = "postgresql://x";
    process.env.SESSION_SECRET = "a".repeat(40);
    const { hashToken, newToken } = await import("@/lib/auth/tokens");
    const t = newToken();
    expect(t.length).toBeGreaterThanOrEqual(43);
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toContain(t);
    expect(newToken()).not.toBe(t);
  });
});
