import { z } from "zod";
import { idField } from "@/lib/academics";
import { wholeNumber } from "@/lib/form";

/** Blank string -> undefined, so optional fields can be left empty. */
const opt = <T extends z.ZodTypeAny>(s: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), s.optional());

/** https-only links, no embedded credentials. Blocks javascript:, data:, http:, file: ... */
export const safeUrl = z
  .string()
  .trim()
  .max(500)
  .refine((u) => {
    try {
      const x = new URL(u);
      return x.protocol === "https:" && !x.username && !x.password;
    } catch {
      return false;
    }
  }, "Links must start with https://");

export const materialSchema = z
  .object({
    subjectId: idField,
    title: z.string().trim().min(3, "Title is too short").max(120),
    description: opt(z.string().trim().max(2000)),
    url: opt(safeUrl),
  })
  .refine((v) => !!(v.description || v.url), { message: "Add notes or a link", path: ["description"] });

// <input type="datetime-local"> gives "YYYY-MM-DDTHH:mm"; treated as UTC.
const dateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Enter a valid due date")
  .transform((s) => new Date(s + ":00Z"))
  .refine((d) => !Number.isNaN(d.getTime()), "Enter a valid due date");

export const assignmentSchema = z.object({
  subjectId: idField,
  title: z.string().trim().min(3, "Title is too short").max(120),
  instructions: z.string().trim().min(10, "Write at least 10 characters of instructions").max(3000),
  dueAt: dateTime.refine((d) => d.getTime() > Date.now(), "Due date must be in the future"),
  maxMarks: wholeNumber().pipe(z.number().int().min(1).max(1000)),
});

export const submissionSchema = z
  .object({
    assignmentId: idField,
    text: opt(z.string().trim().max(5000)),
    url: opt(safeUrl),
  })
  .refine((v) => !!(v.text || v.url), { message: "Write an answer or add a link", path: ["text"] });

export const gradeSchema = z.object({
  submissionId: idField,
  marks: wholeNumber("Enter the marks as a whole number").pipe(z.number().min(0, "Marks cannot be negative").max(1000)),
  feedback: opt(z.string().trim().max(500)),
});

export const idSchema = z.object({ id: idField });
