import { z } from "zod";

const COMMON = new Set([
  "password", "password123", "123456789012", "qwertyuiopas", "letmein12345",
  "welcome12345", "admin1234567", "iloveyou1234", "changeme1234",
]);

/** NIST 800-63B style: length over composition rules, block trivial passwords. */
export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(128, "Use at most 128 characters")
  .refine((p) => !COMMON.has(p.toLowerCase()), "That password is too common")
  .refine((p) => new Set(p).size >= 5, "Use a more varied password");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email")
  .max(120);

export const nameSchema = z.string().trim().min(2).max(80);

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) });
