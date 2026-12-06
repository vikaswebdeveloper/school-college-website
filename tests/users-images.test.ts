import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { changePasswordSchema, createUserSchema, updateUserSchema, userSearchSchema } from "@/lib/users";
import { processGalleryImage, sniffImage } from "@/lib/images";

const id = "abcdefghij1234567890";

describe("create user schema", () => {
  const base = { name: "Asha Rao", email: " Asha@Example.com ", role: "STUDENT" };
  it("normalises email and treats blank optional fields as missing", () => {
    const r = createUserSchema.parse({ ...base, rollNo: "", designation: "", courseId: "", semester: "" });
    expect(r.email).toBe("asha@example.com");
    expect(r.rollNo).toBeUndefined();
    expect(r.courseId).toBeUndefined();
  });
  it("upper-cases roll numbers and rejects odd characters", () => {
    expect(createUserSchema.parse({ ...base, rollNo: "nc26-bca-001" }).rollNo).toBe("NC26-BCA-001");
    expect(createUserSchema.safeParse({ ...base, rollNo: "a b;--" }).success).toBe(false);
  });
  it("only allows known roles", () => {
    expect(createUserSchema.safeParse({ ...base, role: "SUPERUSER" }).success).toBe(false);
    expect(createUserSchema.safeParse({ ...base, role: { $ne: "" } }).success).toBe(false);
  });
  it("does not carry unknown fields such as a password", () => {
    const r = createUserSchema.parse({ ...base, password: "hunter2hunter2" });
    expect("password" in r).toBe(false);
  });
});

describe("update and search schemas", () => {
  it("rejects bad status", () => {
    expect(updateUserSchema.safeParse({ id, name: "Asha Rao", status: "DELETED" }).success).toBe(false);
    expect(updateUserSchema.safeParse({ id, name: "Asha Rao", status: "DISABLED" }).success).toBe(true);
  });
  it("keeps search input bounded", () => {
    expect(userSearchSchema.safeParse({ q: "x".repeat(61) }).success).toBe(false);
    expect(userSearchSchema.safeParse({ page: "-1" }).success).toBe(false);
    expect(userSearchSchema.parse({ page: "3" }).page).toBe(3);
    expect(userSearchSchema.parse({}).page).toBe(1);
  });
});

describe("change password schema", () => {
  it("requires matching confirmation", () => {
    expect(changePasswordSchema.safeParse({ current: "a", password: "b", confirm: "c" }).success).toBe(false);
    expect(changePasswordSchema.safeParse({ current: "a", password: "b", confirm: "b" }).success).toBe(true);
  });
});

describe("gallery images", () => {
  const make = (fmt: "jpeg" | "png" | "webp", w = 2400, h = 1600) =>
    sharp({ create: { width: w, height: h, channels: 3, background: "#336699" } })[fmt]().toBuffer();

  it("identifies images by their bytes, not their name", async () => {
    expect(sniffImage(await make("jpeg"))).toBe("jpeg");
    expect(sniffImage(await make("png"))).toBe("png");
    expect(sniffImage(await make("webp"))).toBe("webp");
    expect(sniffImage(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("GIF89a......................"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<html>............"))).toBeNull();
  });
  it("re-encodes to bounded webp", async () => {
    const out = await processGalleryImage(await make("jpeg"));
    expect(out.width).toBe(1600);
    expect(out.height).toBe(1067);
    expect(sniffImage(out.full)).toBe("webp");
    expect((await sharp(out.thumb).metadata()).width).toBe(480);
  });
  it("strips EXIF metadata such as GPS", async () => {
    const withExif = await sharp({ create: { width: 100, height: 100, channels: 3, background: "#fff" } })
      .jpeg().withExif({ IFD0: { Copyright: "secret-owner" } }).toBuffer();
    expect((await sharp(withExif).metadata()).exif).toBeDefined();
    const out = await processGalleryImage(withExif);
    expect((await sharp(out.full).metadata()).exif).toBeUndefined();
  });
  it("rejects non-images and oversized files", async () => {
    await expect(processGalleryImage(new TextEncoder().encode("<svg></svg>............"))).rejects.toThrow(/accepted/);
    await expect(processGalleryImage(new Uint8Array(6 * 1024 * 1024 + 1))).rejects.toThrow(/larger/);
  });
  it("fails safely on a corrupt image", async () => {
    const bad = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    await expect(processGalleryImage(bad)).rejects.toThrow();
  });
});
