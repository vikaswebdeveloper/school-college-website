import { describe, expect, it } from "vitest";
import { admissionCsvHeaders, admissionRecordSchema, enquirySchema, referenceSchema } from "@/lib/admissions";

const rec = { reference: "nc26/0001", fullName: "Asha Rao", email: "Asha@Example.com", phone: "+91 98765 43210", program: "BSC-CS", status: "SELECTED", meritRank: "3", remarks: "" };

describe("admissionRecordSchema", () => {
  it("accepts a valid record and normalises it", () => {
    const r = admissionRecordSchema.parse(rec);
    expect(r.reference).toBe("NC26/0001");
    expect(r.email).toBe("asha@example.com");
    expect(r.meritRank).toBe(3);
    expect(r.remarks).toBeUndefined();
  });
  it("email, phone, rank, remarks are optional", () =>
    expect(admissionRecordSchema.safeParse({ reference: "A-1", fullName: "Asha Rao", program: "BCOM", status: "APPLIED" }).success).toBe(true));
  it("a blank rank is 'no rank', never 0", () =>
    expect(admissionRecordSchema.parse({ ...rec, meritRank: "" }).meritRank).toBeUndefined());
  it.each([
    ["unknown programme", { program: "HACK" }],
    ["unknown status", { status: "GOD_MODE" }],
    ["rank 0", { meritRank: "0" }],
    ["negative rank", { meritRank: "-2" }],
    ["decimal rank", { meritRank: "1.5" }],
    ["text rank", { meritRank: "first" }],
    ["bad email", { email: "nope" }],
    ["bad phone", { phone: "abc" }],
    ["short name", { fullName: "A" }],
    ["oversize remarks", { remarks: "x".repeat(501) }],
    ["reference with spaces", { reference: "NC 26 1" }],
    ["reference with SQL", { reference: "A'; DROP TABLE" }],
    ["too-short reference", { reference: "A" }],
  ])("rejects %s", (_, patch) => expect(admissionRecordSchema.safeParse({ ...rec, ...patch }).success).toBe(false));
  it("the merit-list publish flag is never accepted from input", () => {
    const r = admissionRecordSchema.parse({ ...rec, meritPublishedAt: "2020-01-01", id: "x" });
    expect("meritPublishedAt" in r || "id" in r).toBe(false);
  });
});

describe("referenceSchema", () => {
  it.each(["NC26-0001", "nc26/12", "A1B2C3"])("accepts %s", (v) => expect(referenceSchema.safeParse(v).success).toBe(true));
});

describe("enquirySchema", () => {
  const e = { name: "Asha", email: "A@B.com", message: "When do classes start?" };
  it("accepts and lowercases email", () => expect(enquirySchema.parse(e).email).toBe("a@b.com"));
  it("rejects a filled honeypot", () => expect(enquirySchema.safeParse({ ...e, website: "x" }).success).toBe(false));
  it("rejects a short message", () => expect(enquirySchema.safeParse({ ...e, message: "hi" }).success).toBe(false));
});

describe("admission CSV headers", () => {
  it("has the documented columns", () =>
    expect([...admissionCsvHeaders]).toEqual(["reference", "full_name", "email", "phone", "program", "status", "merit_rank", "remarks"]));
});
