import { describe, expect, it } from "vitest";
import { gradeFor, isPass, percent, resultRowSchema } from "@/lib/results";
import { buildGrid, slotSchema } from "@/lib/timetable";
import { eventSchema, noticeSchema } from "@/lib/site-content";

const id = "abcdefghij1234567890";

describe("results", () => {
  const row = { email: "a@b.edu", subject_code: "bca-101", year: "2025", marks: "72", max_marks: "100" };
  it("accepts a valid row and normalises the subject code", () => {
    const r = resultRowSchema.safeParse(row);
    expect(r.success && r.data.subject_code).toBe("BCA-101");
  });
  it("rejects blank or negative marks instead of treating them as 0", () => {
    expect(resultRowSchema.safeParse({ ...row, marks: "" }).success).toBe(false);
    expect(resultRowSchema.safeParse({ ...row, marks: "-5" }).success).toBe(false);
  });
  it("rejects marks above the maximum and future years", () => {
    expect(resultRowSchema.safeParse({ ...row, marks: "101" }).success).toBe(false);
    expect(resultRowSchema.safeParse({ ...row, year: "2999" }).success).toBe(false);
  });
  it("grades and pass mark", () => {
    expect(percent(72, 100)).toBe(72);
    expect(gradeFor(95)).toBe("A+");
    expect(gradeFor(39.9)).toBe("F");
    expect(isPass(40)).toBe(true);
    expect(isPass(39)).toBe(false);
  });
});

describe("timetable", () => {
  const slot = { courseId: id, semester: "2", day: "3", startTime: "09:00", endTime: "09:50", subjectId: id, room: "Room 101" };
  it("accepts a valid slot", () => expect(slotSchema.safeParse(slot).success).toBe(true));
  it("rejects bad times, days and reversed ranges", () => {
    expect(slotSchema.safeParse({ ...slot, startTime: "9:00" }).success).toBe(false);
    expect(slotSchema.safeParse({ ...slot, startTime: "25:00" }).success).toBe(false);
    expect(slotSchema.safeParse({ ...slot, day: "7" }).success).toBe(false);
    expect(slotSchema.safeParse({ ...slot, day: "" }).success).toBe(false);
    expect(slotSchema.safeParse({ ...slot, endTime: "08:00" }).success).toBe(false);
  });
  it("builds a grid sorted by time and day", () => {
    const s = (day: number, startTime: string) => ({ day, startTime, endTime: "x", room: "r", subject: { code: "C", name: "N" } });
    const g = buildGrid([s(2, "10:00"), s(1, "09:00"), s(1, "10:00")]);
    expect(g.periods.map((p) => p[0])).toEqual(["09:00", "10:00"]);
    expect(g.days).toEqual([1, 2]);
    expect(g.at(2, "09:00")).toBeUndefined();
    expect(g.at(1, "10:00")).toBeDefined();
  });
});

describe("notices and events", () => {
  it("validates notices and the pinned checkbox", () => {
    const base = { kind: "NEWS", title: "Hello there", summary: "Short", body: "Long enough text" };
    expect(noticeSchema.safeParse(base).success).toBe(true);
    const r = noticeSchema.safeParse({ ...base, pinned: "yes" });
    expect(r.success && r.data.pinned).toBe(true);
    expect(noticeSchema.safeParse({ ...base, kind: "HACK" }).success).toBe(false);
    expect(noticeSchema.safeParse({ ...base, title: "x".repeat(151) }).success).toBe(false);
  });
  it("validates event dates", () => {
    const base = { title: "Quiz night", description: "Fun", venue: "Hall", startsAt: "2027-01-05T10:30" };
    expect(eventSchema.safeParse(base).success).toBe(true);
    expect(eventSchema.safeParse({ ...base, startsAt: "tomorrow" }).success).toBe(false);
    expect(eventSchema.safeParse({ ...base, startsAt: "2027-13-45T10:30" }).success).toBe(false);
  });
});
