"use server";

import { revalidatePath } from "next/cache";
import type { ZodType } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import {
  assignSchema, courseSchema, deleteSchema, departmentSchema, enrolSchema, idOnly, subjectSchema,
  updateCourseSchema, updateDepartmentSchema, updateSubjectSchema,
} from "@/lib/academics";
import { audit, requireRole } from "@/lib/auth/session";

export type FormState = { error?: string; ok?: string };

// Every action re-checks ADMIN: server actions are public POST endpoints.

const fields = (fd: FormData) =>
  Object.fromEntries([...fd.entries()].filter((e): e is [string, string] => typeof e[1] === "string"));
function parse<T>(schema: ZodType<T>, fd: FormData): { data: T } | { error: string } {
  const r = schema.safeParse(fields(fd));
  return r.success ? { data: r.data } : { error: r.error.issues[0]?.message ?? "Please check the form" };
}
const dup = (e: unknown, msg: string): FormState => {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: msg };
  throw e;
};
const done = (path: string, ok: string): FormState => {
  revalidatePath(path);
  return { ok };
};

export async function createDepartmentAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(departmentSchema, fd);
  if ("error" in p) return p;
  try {
    const d = await db.department.create({ data: p.data });
    await audit("department.create", admin.id, { id: d.id });
  } catch (e) {
    return dup(e, "A department with that code or name already exists.");
  }
  return done("/dashboard/admin/academics/departments", "Department created.");
}

export async function createCourseAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(courseSchema, fd);
  if ("error" in p) return p;
  if (!(await db.department.findUnique({ where: { id: p.data.departmentId }, select: { id: true } })))
    return { error: "Department not found." };
  try {
    const c = await db.course.create({ data: p.data });
    await audit("course.create", admin.id, { id: c.id });
  } catch (e) {
    return dup(e, "A course with that code already exists.");
  }
  return done("/dashboard/admin/academics/courses", "Course created.");
}

export async function createSubjectAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(subjectSchema, fd);
  if ("error" in p) return p;
  const course = await db.course.findUnique({ where: { id: p.data.courseId } });
  if (!course) return { error: "Course not found." };
  if (p.data.semester > course.semesters) return { error: `This course has only ${course.semesters} semesters.` };
  try {
    const s = await db.subject.create({ data: p.data });
    await audit("subject.create", admin.id, { id: s.id });
  } catch (e) {
    return dup(e, "A subject with that code already exists.");
  }
  return done("/dashboard/admin/academics/subjects", "Subject created.");
}

export async function enrolStudentAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(enrolSchema, fd);
  if ("error" in p) return p;
  const [user, course] = await Promise.all([
    db.user.findUnique({ where: { email: p.data.email }, select: { id: true, role: true, status: true } }),
    db.course.findUnique({ where: { id: p.data.courseId } }),
  ]);
  // Same message for "no such user" and "not a student": no account probing even by admins' typos.
  if (!user || user.role !== "STUDENT" || user.status !== "ACTIVE") return { error: "No active student account with that email." };
  if (!course) return { error: "Course not found." };
  if (p.data.semester > course.semesters) return { error: `This course has only ${course.semesters} semesters.` };
  // Upsert so re-enrolling a withdrawn student reactivates the same row.
  const e = await db.enrolment.upsert({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    create: { userId: user.id, courseId: course.id, semester: p.data.semester },
    update: { semester: p.data.semester, status: "ACTIVE" },
  });
  await audit("enrolment.set", admin.id, { id: e.id, semester: e.semester });
  return done("/dashboard/admin/academics/enrolments", "Student enrolled.");
}

export async function withdrawEnrolmentAction(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const p = parse(idOnly, fd);
  if ("error" in p) return;
  const r = await db.enrolment.updateMany({ where: { id: p.data.id, status: "ACTIVE" }, data: { status: "WITHDRAWN" } });
  if (r.count) await audit("enrolment.withdraw", admin.id, { id: p.data.id });
  revalidatePath("/dashboard/admin/academics/enrolments");
}

export async function assignFacultyAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(assignSchema, fd);
  if ("error" in p) return p;
  const [user, subject] = await Promise.all([
    db.user.findUnique({ where: { email: p.data.email }, select: { id: true, role: true, status: true } }),
    db.subject.findUnique({ where: { id: p.data.subjectId }, select: { id: true } }),
  ]);
  if (!user || user.role !== "FACULTY" || user.status !== "ACTIVE") return { error: "No active faculty account with that email." };
  if (!subject) return { error: "Subject not found." };
  try {
    await db.subjectAssignment.create({ data: { userId: user.id, subjectId: subject.id } });
    await audit("assignment.create", admin.id, { subjectId: subject.id });
  } catch (e) {
    return dup(e, "That faculty member is already assigned to this subject.");
  }
  return done("/dashboard/admin/academics/assignments", "Faculty assigned.");
}

export async function unassignFacultyAction(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const p = parse(idOnly, fd);
  if ("error" in p) return;
  const r = await db.subjectAssignment.deleteMany({ where: { id: p.data.id } });
  if (r.count) await audit("assignment.remove", admin.id, { id: p.data.id });
  revalidatePath("/dashboard/admin/academics/assignments");
}

// ---------- Edit ----------

export async function updateDepartmentAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(updateDepartmentSchema, fd);
  if ("error" in p) return p;
  const { id, ...data } = p.data;
  try {
    const r = await db.department.updateMany({ where: { id }, data });
    if (!r.count) return { error: "Department not found." };
  } catch (e) {
    return dup(e, "Another department already uses that code or name.");
  }
  await audit("department.update", admin.id, { id });
  return done("/dashboard/admin/academics/departments", "Department updated.");
}

export async function updateCourseAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(updateCourseSchema, fd);
  if ("error" in p) return p;
  const { id, ...data } = p.data;
  if (!(await db.department.findUnique({ where: { id: data.departmentId }, select: { id: true } }))) return { error: "Department not found." };
  // Cannot shorten a course below semesters already in use.
  const [sub, enr] = await Promise.all([
    db.subject.aggregate({ where: { courseId: id }, _max: { semester: true } }),
    db.enrolment.aggregate({ where: { courseId: id }, _max: { semester: true } }),
  ]);
  const inUse = Math.max(sub._max.semester ?? 0, enr._max.semester ?? 0);
  if (data.semesters < inUse) return { error: `Semesters in use go up to ${inUse}; it cannot be fewer than that.` };
  try {
    const r = await db.course.updateMany({ where: { id }, data });
    if (!r.count) return { error: "Course not found." };
  } catch (e) {
    return dup(e, "Another course already uses that code.");
  }
  await audit("course.update", admin.id, { id });
  return done("/dashboard/admin/academics/courses", "Course updated.");
}

export async function updateSubjectAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(updateSubjectSchema, fd);
  if ("error" in p) return p;
  const { id, ...data } = p.data;
  const subject = await db.subject.findUnique({ where: { id }, include: { course: { select: { semesters: true } } } });
  if (!subject) return { error: "Subject not found." };
  if (data.semester > subject.course.semesters) return { error: `This course has only ${subject.course.semesters} semesters.` };
  try {
    await db.subject.update({ where: { id }, data });
  } catch (e) {
    return dup(e, "Another subject already uses that code.");
  }
  await audit("subject.update", admin.id, { id });
  return done("/dashboard/admin/academics/subjects", "Subject updated.");
}

// ---------- Delete (only when nothing depends on it) ----------

export async function deleteDepartmentAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(deleteSchema, fd);
  if ("error" in p) return p;
  const courses = await db.course.count({ where: { departmentId: p.data.id } });
  if (courses) return { error: `Cannot delete: ${courses} course(s) belong to this department.` };
  const r = await db.department.deleteMany({ where: { id: p.data.id } });
  if (r.count) await audit("department.delete", admin.id, { id: p.data.id });
  revalidatePath("/dashboard/admin/academics/departments");
  redirect("/dashboard/admin/academics/departments");
}

export async function deleteCourseAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(deleteSchema, fd);
  if ("error" in p) return p;
  const [subjects, enrolments] = await Promise.all([
    db.subject.count({ where: { courseId: p.data.id } }),
    db.enrolment.count({ where: { courseId: p.data.id } }),
  ]);
  if (subjects || enrolments) return { error: `Cannot delete: ${subjects} subject(s) and ${enrolments} enrolment(s) depend on this course.` };
  const r = await db.course.deleteMany({ where: { id: p.data.id } });
  if (r.count) await audit("course.delete", admin.id, { id: p.data.id });
  revalidatePath("/dashboard/admin/academics/courses");
  redirect("/dashboard/admin/academics/courses");
}

export async function deleteSubjectAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  const p = parse(deleteSchema, fd);
  if ("error" in p) return p;
  const [teachers, materials, homework, attendance] = await Promise.all([
    db.subjectAssignment.count({ where: { subjectId: p.data.id } }),
    db.material.count({ where: { subjectId: p.data.id } }),
    db.assignment.count({ where: { subjectId: p.data.id } }),
    db.attendanceRecord.count({ where: { subjectId: p.data.id } }),
  ]);
  if (teachers || materials || homework || attendance)
    return { error: `Cannot delete: ${teachers} faculty assignment(s), ${materials} material(s), ${homework} assignment(s) and ${attendance} attendance record(s) exist for this subject.` };
  const r = await db.subject.deleteMany({ where: { id: p.data.id } });
  if (r.count) await audit("subject.delete", admin.id, { id: p.data.id });
  revalidatePath("/dashboard/admin/academics/subjects");
  redirect("/dashboard/admin/academics/subjects");
}
