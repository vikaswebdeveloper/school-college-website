import { z } from "zod";
import { wholeNumber } from "@/lib/form";

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const dayName = (d: number) => DAYS[d - 1] ?? "";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24 hour time like 09:00");

export const slotSchema = z
  .object({
    courseId: z.string().min(10).max(40),
    semester: wholeNumber().refine((n) => n >= 1 && n <= 12, "Semester must be 1 to 12"),
    day: wholeNumber().refine((n) => n >= 1 && n <= 6, "Choose a day"),
    startTime: time,
    endTime: time,
    subjectId: z.string().min(10).max(40),
    room: z.string().trim().min(1, "Enter a room").max(30),
  })
  .refine((s) => s.endTime > s.startTime, { message: "End time must be after start time", path: ["endTime"] });

export type Slot = { day: number; startTime: string; endTime: string; room: string; subject: { code: string; name: string } };

/** Group slots into a grid: columns are distinct periods, rows are days. */
export function buildGrid(slots: Slot[]) {
  const periods = [...new Map(slots.map((s) => [s.startTime, s.endTime])).entries()].sort(([a], [b]) => a.localeCompare(b));
  const days = [...new Set(slots.map((s) => s.day))].sort((a, b) => a - b);
  const cell = new Map(slots.map((s) => [`${s.day}|${s.startTime}`, s]));
  return { periods, days, at: (day: number, start: string) => cell.get(`${day}|${start}`) };
}
