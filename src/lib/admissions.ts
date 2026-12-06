import { z } from "zod";
import { emailSchema } from "@/lib/auth/policy";

// Placeholder programme catalogue. Replace with real programmes.
export const programs = [
  { code: "BSC-CS", name: "B.Sc. Computer Science" },
  { code: "BSC-PHY", name: "B.Sc. Physics" },
  { code: "BCOM", name: "B.Com." },
  { code: "BA-ENG", name: "B.A. English" },
  { code: "BBA", name: "BBA" },
  { code: "MCA", name: "MCA" },
] as const;
export const programCodes = programs.map((p) => p.code) as [string, ...string[]];
export const programName = (code: string | null) => programs.find((p) => p.code === code)?.name ?? code ?? "-";

export const admissionStatuses = ["APPLIED", "SHORTLISTED", "SELECTED", "WAITLISTED", "REJECTED", "ADMITTED"] as const;
export const statusLabel = new Map<string, string>(
  Object.entries({
    APPLIED: "Applied (offline)",
    SHORTLISTED: "Shortlisted",
    SELECTED: "Selected",
    WAITLISTED: "Waitlisted",
    REJECTED: "Not selected",
    ADMITTED: "Admitted",
  }),
);

const opt = <T extends z.ZodTypeAny>(s: T) =>
  z.preprocess((v) => (v === "" || v === null || (typeof v === "string" && v.trim() === "") ? undefined : v), s.optional());

const phone = z.string().trim().regex(/^\+?[0-9][0-9 \-]{6,17}$/, "Enter a valid phone number");

export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  phone: opt(phone),
  program: opt(z.enum(programCodes)),
  message: z.string().trim().min(10, "Please write at least 10 characters").max(1500),
  website: z.string().max(0).optional().default(""), // honeypot
});

/** The offline application number, typed in by staff. */
export const referenceSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9/-]{2,23}$/, "Reference: 3-24 letters, digits, - or /");

export const admissionRecordSchema = z.object({
  reference: referenceSchema,
  fullName: z.string().trim().min(2, "Enter the full name").max(100),
  email: opt(emailSchema),
  phone: opt(phone),
  program: z.enum(programCodes, { message: "Choose a programme" }),
  status: z.enum(admissionStatuses, { message: "Choose a status" }),
  // Strict: a blank rank is "no rank", never 0.
  meritRank: opt(z.string().trim().regex(/^\d{1,5}$/, "Rank must be a whole number").transform(Number).pipe(z.number().int().min(1))),
  remarks: opt(z.string().trim().max(500)),
});
export type AdmissionRecordInput = z.infer<typeof admissionRecordSchema>;

export const admissionCsvHeaders = ["reference", "full_name", "email", "phone", "program", "status", "merit_rank", "remarks"] as const;
