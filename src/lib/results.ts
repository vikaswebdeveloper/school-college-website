import { z } from "zod";
import { emailSchema } from "@/lib/auth/policy";

export const resultCsvHeaders = ["email", "subject_code", "year", "marks", "max_marks"] as const;

const whole = (label: string, min: number, max: number) =>
  z.string().trim().regex(/^\d{1,4}$/, `${label} must be a whole number`).transform(Number).pipe(z.number().int().min(min, `${label} is too small`).max(max, `${label} is too large`));

export const resultRowSchema = z
  .object({
    email: emailSchema,
    subject_code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9-]{1,19}$/, "Invalid subject code"),
    year: whole("Year", 2000, new Date().getUTCFullYear()),
    marks: whole("Marks", 0, 1000),
    max_marks: whole("Maximum marks", 1, 1000),
  })
  .refine((r) => r.marks <= r.max_marks, { message: "Marks cannot be more than the maximum", path: ["marks"] });

export const percent = (marks: number, max: number) => Math.round((marks / max) * 1000) / 10;

/** Simple 10 point style bands. The college can change these later. */
export function gradeFor(p: number) {
  if (p >= 90) return "A+";
  if (p >= 80) return "A";
  if (p >= 70) return "B+";
  if (p >= 60) return "B";
  if (p >= 50) return "C";
  if (p >= 40) return "D";
  return "F";
}
export const isPass = (p: number) => p >= 40;
