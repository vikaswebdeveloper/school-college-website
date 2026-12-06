import { describe, expect, it } from "vitest";
import { assignSchema, courseSchema, departmentSchema, enrolSchema, subjectSchema } from "@/lib/academics";

const id = "clxabcdefghij12345";

describe("academic input validation", () => {
  it("normalises codes to uppercase", () => expect(departmentSchema.parse({ code: " cs-1 ", name: "Computer Science" }).code).toBe("CS-1"));
  it.each(["", "a", "has space", "semi;colon", "x".repeat(21), "'; DROP TABLE"])("rejects code %j", (code) =>
    expect(departmentSchema.safeParse({ code, name: "Science" }).success).toBe(false));
  it("course: semesters bounded 1-12", () => {
    expect(courseSchema.safeParse({ code: "BSC", name: "B.Sc", departmentId: id, semesters: "6" }).success).toBe(true);
    for (const semesters of ["0", "13", "-1", "2.5", "abc"])
      expect(courseSchema.safeParse({ code: "BSC", name: "B.Sc", departmentId: id, semesters }).success).toBe(false);
  });
  it("subject: credits and semester bounded", () => {
    const ok = { code: "CS101", name: "Intro", courseId: id, semester: "1", credits: "4" };
    expect(subjectSchema.safeParse(ok).success).toBe(true);
    expect(subjectSchema.safeParse({ ...ok, credits: "99" }).success).toBe(false);
    expect(subjectSchema.safeParse({ ...ok, semester: "0" }).success).toBe(false);
  });
  it("ids must look like ids (no injection payloads)", () => {
    expect(assignSchema.safeParse({ email: "f@x.edu", subjectId: "1 OR 1=1" }).success).toBe(false);
    expect(enrolSchema.safeParse({ email: "s@x.edu", courseId: "../../etc", semester: "1" }).success).toBe(false);
  });
  it("emails are lowercased", () => expect(assignSchema.parse({ email: "F@X.EDU", subjectId: id }).email).toBe("f@x.edu"));
});
