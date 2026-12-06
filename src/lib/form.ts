import { z, type ZodType } from "zod";

/** Parse FormData (string values only) against a schema. */
export function parseForm<T>(schema: ZodType<T>, fd: FormData): { data: T } | { error: string } {
  const o = Object.fromEntries([...fd.entries()].filter((e): e is [string, string] => typeof e[1] === "string"));
  const r = schema.safeParse(o);
  return r.success ? { data: r.data } : { error: r.error.issues[0]?.message ?? "Please check the form" };
}

/**
 * Strict numeric form fields. Unlike z.coerce.number(), a blank string is an
 * error instead of silently becoming 0.
 */
export const wholeNumber = (msg = "Enter a whole number") =>
  z.string().trim().regex(/^-?\d+$/, msg).transform(Number);
export const decimalNumber = (msg = "Enter a number") =>
  z.string().trim().regex(/^(?:\d{1,4}|\d{1,4}\.\d{1,2})$/, msg).transform(Number);
