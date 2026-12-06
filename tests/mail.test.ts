import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

beforeAll(() => {
  process.env.DATABASE_URL = "postgres://u:p@localhost/db";
  process.env.SESSION_SECRET = "x".repeat(40);
  process.env.SMTP_HOST = "";
});

describe("sendMail", () => {
  it("rejects line breaks in recipient, subject and reply-to (header injection)", async () => {
    const { sendMail } = await import("@/lib/mail");
    const base = { to: "a@b.edu", subject: "Hello", text: "Body" };
    await expect(sendMail({ ...base, to: "a@b.edu\r\nBcc: evil@x.com" })).rejects.toThrow(/recipient/);
    await expect(sendMail({ ...base, subject: "Hi\nBcc: evil@x.com" })).rejects.toThrow(/subject/);
    await expect(sendMail({ ...base, replyTo: "a@b.edu\r\nX: y" })).rejects.toThrow(/reply-to/);
  });
  it("prints to the log (does not send) when no SMTP host is set", async () => {
    const { sendMail } = await import("@/lib/mail");
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    await sendMail({ to: "a@b.edu", subject: "Hello", text: "Body" });
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
  it("sendMailQuietly reports failure instead of throwing, and never logs the address", async () => {
    const { sendMailQuietly } = await import("@/lib/mail");
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const ok = await sendMailQuietly({ to: "secret@person.edu\nBcc: x", subject: "s", text: "t" });
    expect(ok).toBe(false);
    expect(JSON.stringify(err.mock.calls)).not.toContain("secret@person.edu");
    err.mockRestore();
  });
});
