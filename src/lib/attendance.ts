import { z } from "zod";
import { idField } from "@/lib/academics";
import { emailSchema } from "@/lib/auth/policy";

/** Students below this percentage are flagged. */
export const ATTENDANCE_THRESHOLD = 75;

export const monthKey = (d: Date) => d.toISOString().slice(0, 7);
const currentMonthKey = () => monthKey(new Date());

/** "YYYY-MM" -> Date on the 1st (UTC). Future months are refused. */
export const monthSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Enter the month as YYYY-MM")
  .refine((m) => m <= currentMonthKey(), "That month has not happened yet")
  .refine((m) => m >= "2000-01", "Enter a valid month")
  .transform((m) => new Date(`${m}-01T00:00:00Z`));

const count = (label: string, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, `${label} must be a whole number`)
    .transform(Number)
    .pipe(z.number().int().min(0).max(max, `${label} is too large`));

export const heldSchema = count("Classes held", 366);
export const attendedSchema = count("Classes attended", 366);

export const sheetHeaderSchema = z.object({ subjectId: idField, month: monthSchema, held: heldSchema });

export const attendanceCsvHeaders = ["email", "subject_code", "month", "held", "attended"] as const;
export const attendanceRowSchema = z
  .object({
    email: emailSchema,
    subject_code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9-]{1,19}$/, "Invalid subject code"),
    month: monthSchema,
    held: heldSchema,
    attended: attendedSchema,
  })
  .refine((r) => r.attended <= r.held, { message: "attended cannot be more than held", path: ["attended"] });

export const pct = (attended: number, held: number) => (held <= 0 ? null : Math.round((attended / held) * 1000) / 10);
export const isLow = (p: number | null) => p !== null && p < ATTENDANCE_THRESHOLD;

/** Group monthly records into per-subject totals. */
export function summarise<T extends { subjectId: string; held: number; attended: number }>(records: T[]) {
  const map = new Map<string, { subjectId: string; held: number; attended: number }>();
  for (const r of records) {
    const cur = map.get(r.subjectId) ?? { subjectId: r.subjectId, held: 0, attended: 0 };
    cur.held += r.held;
    cur.attended += r.attended;
    map.set(r.subjectId, cur);
  }
  return [...map.values()].map((s) => ({ ...s, percent: pct(s.attended, s.held) }));
}
