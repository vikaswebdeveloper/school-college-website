"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth/session";
import { parseForm } from "@/lib/form";
import { slotSchema } from "@/lib/timetable";

export type FormState = { error?: string; ok?: string };

const refresh = (code?: string) => {
  revalidatePath("/dashboard/admin/timetable");
  revalidatePath("/academics/timetable", "layout");
  if (code) revalidatePath(`/academics/timetable/${code}`);
};

export async function addSlotAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parseForm(slotSchema, fd);
  if ("error" in p) return p;
  // The subject must belong to this programme and semester.
  const subject = await db.subject.findUnique({ where: { id: p.data.subjectId }, select: { courseId: true, semester: true, course: { select: { code: true } } } });
  if (!subject || subject.courseId !== p.data.courseId || subject.semester !== p.data.semester) {
    return { error: "That subject does not belong to this programme and semester." };
  }
  const clash = await db.timetableSlot.findUnique({
    where: { courseId_semester_day_startTime: { courseId: p.data.courseId, semester: p.data.semester, day: p.data.day, startTime: p.data.startTime } },
    select: { id: true },
  });
  if (clash) return { error: "There is already a class at that day and start time." };
  const slot = await db.timetableSlot.create({ data: p.data });
  await audit("timetable.add", admin.id, { id: slot.id });
  refresh(subject.course.code);
  return { ok: "Class added." };
}

export async function deleteSlotAction(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const p = parseForm(z.object({ id: z.string().min(10).max(40) }), fd);
  if ("error" in p) return;
  const slot = await db.timetableSlot.findUnique({ where: { id: p.data.id }, select: { course: { select: { code: true } } } });
  if (!slot) return;
  await db.timetableSlot.delete({ where: { id: p.data.id } });
  await audit("timetable.delete", admin.id, { id: p.data.id });
  refresh(slot.course.code);
}
