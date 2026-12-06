import { z } from "zod";

export const noticeSchema = z.object({
  kind: z.enum(["NEWS", "NOTICE", "CIRCULAR", "EXAM"]),
  title: z.string().trim().min(3, "Title is too short").max(150),
  summary: z.string().trim().min(3, "Summary is too short").max(300),
  body: z.string().trim().min(3, "Write the full text").max(5000),
  pinned: z.string().optional().transform((v) => v === "yes"),
});

const when = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose a date and time").transform((v) => new Date(`${v}:00Z`)).refine((d) => !Number.isNaN(d.getTime()), "Invalid date");

export const eventSchema = z.object({
  title: z.string().trim().min(3, "Title is too short").max(150),
  description: z.string().trim().min(3, "Add a short description").max(1000),
  venue: z.string().trim().min(2, "Enter the venue").max(120),
  startsAt: when,
});
