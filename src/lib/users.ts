import { z } from "zod";
import { emailSchema, nameSchema } from "@/lib/auth/policy";
import { wholeNumber } from "@/lib/form";

export const ROLES = ["STUDENT", "FACULTY", "PARENT", "ADMIN"] as const;
export const roleLabel = new Map<string, string>([["STUDENT", "Student"], ["FACULTY", "Faculty"], ["PARENT", "Parent"], ["ADMIN", "Admin"]]);

const optional = (schema: z.ZodString) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema.optional());

const rollNo = optional(z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9-]{2,24}$/, "Roll number: letters, digits and hyphens, 3 to 25 characters"));
const designation = optional(z.string().trim().min(2).max(60));
const id = z.string().min(10).max(40);

export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  role: z.enum(ROLES),
  rollNo,
  designation,
  courseId: optional(id),
  semester: optional(z.string().regex(/^\d{1,2}$/, "Enter the semester as a number")),
});

export const updateUserSchema = z.object({
  id,
  name: nameSchema,
  rollNo,
  designation,
  status: z.enum(["ACTIVE", "DISABLED"]),
});

export const idOnly = z.object({ id });

export const userSearchSchema = z.object({
  q: z.string().trim().max(60).optional(),
  role: z.enum(ROLES).optional(),
  page: z.string().regex(/^\d{1,4}$/).optional().transform((v) => Math.max(1, Number(v ?? 1))),
});

export const changePasswordSchema = z
  .object({ current: z.string().min(1).max(128), password: z.string(), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const PAGE_SIZE = 25;
export { wholeNumber };
