import "server-only";
import { db } from "@/lib/db";

/** Is this faculty member assigned to teach the subject? */
export async function isAssigned(userId: string, subjectId: string) {
  return !!(await db.subjectAssignment.findUnique({ where: { userId_subjectId: { userId, subjectId } }, select: { id: true } }));
}

/**
 * May this student see the subject's coursework?
 * Yes if they are actively enrolled in its course and have reached its semester.
 */
export async function studentCanAccess(userId: string, subject: { courseId: string; semester: number }) {
  return !!(await db.enrolment.findFirst({
    where: { userId, courseId: subject.courseId, status: "ACTIVE", semester: { gte: subject.semester } },
    select: { id: true },
  }));
}
