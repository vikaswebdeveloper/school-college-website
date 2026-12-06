import { describe, expect, it } from "vitest";
import { CSV_MAX_CHARS, CSV_MAX_ROWS, parseCsv } from "@/lib/csv";
import { ATTENDANCE_THRESHOLD, attendanceRowSchema, heldSchema, isLow, monthSchema, pct, sheetHeaderSchema, summarise } from "@/lib/attendance";

const H = ["a", "b", "c"] as const;
const ok = (r: ReturnType<typeof parseCsv>) => ("rows" in r ? r.rows : null);

describe("parseCsv", () => {
  it("parses a valid CSV and records line numbers", () => {
    const r = ok(parseCsv("a,b,c\n1,2,3\n\n4, 5 ,6\r\n", H));
    expect(r?.map((x) => x.values)).toEqual([{ a: "1", b: "2", c: "3" }, { a: "4", b: "5", c: "6" }]);
    expect(r?.map((x) => x.line)).toEqual([2, 4]);
  });
  it("header is case-insensitive", () => expect(ok(parseCsv("A,B,C\n1,2,3", H))).toHaveLength(1));
  it.each([
    ["wrong header", "x,y,z\n1,2,3"],
    ["wrong header order", "b,a,c\n1,2,3"],
    ["too few columns", "a,b,c\n1,2"],
    ["too many columns", "a,b,c\n1,2,3,4"],
    ["quoted values", 'a,b,c\n"1,5",2,3'],
    ["no data rows", "a,b,c\n"],
    ["empty input", "   \n  "],
    ["control characters", "a,b,c\n1,2,3\u0000"],
  ])("rejects %s", (_, text) => expect("error" in parseCsv(text, H)).toBe(true));
  it("enforces size and row limits", () => {
    expect("error" in parseCsv("a,b,c\n" + "x".repeat(CSV_MAX_CHARS), H)).toBe(true);
    const many = "a,b,c\n" + Array.from({ length: CSV_MAX_ROWS + 1 }, () => "1,2,3").join("\n");
    expect("error" in parseCsv(many, H)).toBe(true);
    const exact = "a,b,c\n" + Array.from({ length: CSV_MAX_ROWS }, () => "1,2,3").join("\n");
    expect("rows" in parseCsv(exact, H)).toBe(true);
  });
  it("keeps formula-looking text as inert data", () =>
    expect(ok(parseCsv("a,b,c\n=HYPERLINK(1),2,3", H))?.at(0)?.values.a).toBe("=HYPERLINK(1)"));
});

describe("attendance rules", () => {
  it("month: accepts past/current, rejects future and bad formats", () => {
    expect(monthSchema.safeParse("2024-03").success).toBe(true);
    expect(monthSchema.parse("2024-03").toISOString()).toBe("2024-03-01T00:00:00.000Z");
    for (const m of ["2999-01", "2024-13", "2024-00", "24-03", "2024-3", "1999-12", "March", ""]) expect(monthSchema.safeParse(m).success).toBe(false);
  });
  it("held/attended: strict whole numbers, blank is NOT 0", () => {
    expect(heldSchema.parse("26")).toBe(26);
    for (const v of ["", " ", "-1", "1.5", "abc", "367", "1e3", "0x10"]) expect(heldSchema.safeParse(v).success).toBe(false);
  });
  it("row: attended cannot exceed held", () => {
    const base = { email: "S@X.edu", subject_code: "cs101", month: "2024-03", held: "20", attended: "18" };
    const r = attendanceRowSchema.parse(base);
    expect(r.email).toBe("s@x.edu");
    expect(r.subject_code).toBe("CS101");
    expect(attendanceRowSchema.safeParse({ ...base, attended: "21" }).success).toBe(false);
    expect(attendanceRowSchema.safeParse({ ...base, subject_code: "CS 101;" }).success).toBe(false);
  });
  it("sheet header requires a valid id, month and held", () => {
    expect(sheetHeaderSchema.safeParse({ subjectId: "clxabcdefghij12345", month: "2024-03", held: "20" }).success).toBe(true);
    expect(sheetHeaderSchema.safeParse({ subjectId: "1 OR 1=1", month: "2024-03", held: "20" }).success).toBe(false);
  });
  it("pct and the low-attendance flag", () => {
    expect(pct(18, 20)).toBe(90);
    expect(pct(1, 3)).toBe(33.3);
    expect(pct(0, 0)).toBeNull();
    expect(isLow(pct(14, 20))).toBe(true); // 70%
    expect(isLow(pct(15, 20))).toBe(false); // exactly 75% is OK
    expect(isLow(null)).toBe(false);
    expect(ATTENDANCE_THRESHOLD).toBe(75);
  });
  it("summarise totals months per subject", () => {
    const s = summarise([
      { subjectId: "a", held: 20, attended: 15 },
      { subjectId: "a", held: 20, attended: 10 },
      { subjectId: "b", held: 10, attended: 10 },
    ]);
    expect(s.find((x) => x.subjectId === "a")).toMatchObject({ held: 40, attended: 25, percent: 62.5 });
    expect(s.find((x) => x.subjectId === "b")?.percent).toBe(100);
  });
});
