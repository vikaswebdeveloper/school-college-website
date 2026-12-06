import { describe, expect, it } from "vitest";
import { assignmentSchema, gradeSchema, materialSchema, safeUrl, submissionSchema } from "@/lib/coursework";
import { deleteSchema, updateSubjectSchema } from "@/lib/academics";

const id = "clxabcdefghij12345";

describe("safeUrl (https only)", () => {
  it("accepts https links", () => expect(safeUrl.safeParse("https://example.edu/notes.pdf?x=1").success).toBe(true));
  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "http://example.edu",
    "file:///etc/passwd",
    "ftp://example.edu",
    "//example.edu",
    "example.edu",
    "https://user:pass@example.edu",
    "https://" + "a".repeat(600) + ".com",
    "",
  ])("rejects %j", (u) => expect(safeUrl.safeParse(u).success).toBe(false));
});

describe("materialSchema", () => {
  const ok = { subjectId: id, title: "Unit 1 notes", description: "Read chapter 1" };
  it("accepts notes only, link only", () => {
    expect(materialSchema.safeParse(ok).success).toBe(true);
    expect(materialSchema.safeParse({ subjectId: id, title: "Slides", description: "", url: "https://x.edu/a" }).success).toBe(true);
  });
  it("needs notes or a link", () => expect(materialSchema.safeParse({ subjectId: id, title: "Empty", description: "", url: "" }).success).toBe(false));
  it("rejects a javascript: link", () => expect(materialSchema.safeParse({ ...ok, url: "javascript:alert(1)" }).success).toBe(false));
});

describe("assignmentSchema", () => {
  const future = new Date(Date.now() + 864e5).toISOString().slice(0, 16);
  const ok = { subjectId: id, title: "Essay 1", instructions: "Write 500 words on topic X.", dueAt: future, maxMarks: "20" };
  it("accepts a future due date", () => expect(assignmentSchema.safeParse(ok).success).toBe(true));
  it("rejects a past due date", () => expect(assignmentSchema.safeParse({ ...ok, dueAt: "2020-01-01T10:00" }).success).toBe(false));
  it.each([["bad format", "tomorrow"], ["seconds", "2999-01-01T10:00:00"], ["impossible", "2999-13-45T10:00"]])("rejects %s due date", (_, dueAt) =>
    expect(assignmentSchema.safeParse({ ...ok, dueAt }).success).toBe(false));
  it("bounds max marks", () => {
    for (const maxMarks of ["0", "1001", "-5", "1.5"]) expect(assignmentSchema.safeParse({ ...ok, maxMarks }).success).toBe(false);
  });
});

describe("submissionSchema / gradeSchema", () => {
  it("needs an answer or a link", () => {
    expect(submissionSchema.safeParse({ assignmentId: id, text: "", url: "" }).success).toBe(false);
    expect(submissionSchema.safeParse({ assignmentId: id, text: "My answer" }).success).toBe(true);
  });
  it("caps answer length", () => expect(submissionSchema.safeParse({ assignmentId: id, text: "x".repeat(5001) }).success).toBe(false));
  it("does not carry a student id or marks (never read from the form)", () => {
    const r = submissionSchema.parse({ assignmentId: id, text: "hi", studentId: "other", marks: "100" });
    expect("studentId" in r || "marks" in r).toBe(false);
  });
  it("blank marks never silently become 0", () =>
    expect(gradeSchema.safeParse({ submissionId: id, marks: "  " }).success).toBe(false));
  it("grade: marks must be a non-negative integer", () => {
    expect(gradeSchema.safeParse({ submissionId: id, marks: "15" }).success).toBe(true);
    for (const marks of ["-1", "1.5", "abc", ""]) expect(gradeSchema.safeParse({ submissionId: id, marks }).success).toBe(false);
  });
});

describe("edit/delete schemas", () => {
  it("delete requires explicit confirmation", () => {
    expect(deleteSchema.safeParse({ id, confirm: "yes" }).success).toBe(true);
    expect(deleteSchema.safeParse({ id }).success).toBe(false);
    expect(deleteSchema.safeParse({ id, confirm: "no" }).success).toBe(false);
  });
  it("subject update cannot move a subject to another course", () => {
    const r = updateSubjectSchema.parse({ id, code: "cs1", name: "Intro", semester: "1", credits: "3", courseId: "other" });
    expect("courseId" in r).toBe(false);
  });
});
