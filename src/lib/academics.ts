import { z } from "zod";
import { emailSchema } from "@/lib/auth/policy";

const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9-]{1,19}$/, "Code: 2-20 letters, digits or hyphens");
const name = z.string().trim().min(2, "Name is too short").max(100);
const id = z.string().regex(/^[a-z0-9]{10,40}$/i, "Invalid selection");

export const departmentSchema = z.object({ code, name });
export const courseSchema = z.object({
  code,
  name,
  departmentId: id,
  semesters: z.coerce.number().int().min(1).max(12),
});
export const subjectSchema = z.object({
  code,
  name,
  courseId: id,
  semester: z.coerce.number().int().min(1).max(12),
  credits: z.coerce.number().int().min(1).max(12),
});
export const enrolSchema = z.object({
  email: emailSchema,
  courseId: id,
  semester: z.coerce.number().int().min(1).max(12),
});
export const assignSchema = z.object({ email: emailSchema, subjectId: id });
export const idOnly = z.object({ id });

export const idField = id;
export const confirmField = z.literal("yes", { message: "Tick the box to confirm" });
export const updateDepartmentSchema = departmentSchema.extend({ id: idField });
export const updateCourseSchema = courseSchema.extend({ id: idField });
export const updateSubjectSchema = subjectSchema.omit({ courseId: true }).extend({ id: idField });
export const deleteSchema = z.object({ id: idField, confirm: confirmField });
