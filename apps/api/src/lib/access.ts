import type { Role } from "@prisma/client";
import { prisma } from "./prisma";
import { forbidden, notFound } from "./errors";

type Actor = { id: string; role: Role };

export const isStaffOf = (actor: Actor | undefined, instructorId: string) =>
  !!actor && (actor.role === "ADMIN" || actor.id === instructorId);

/** Loads a course and requires the actor to be its instructor or an admin. */
export async function requireCourseOwner(courseId: string, actor: Actor) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw notFound("Course not found");
  if (!isStaffOf(actor, course.instructorId)) throw forbidden();
  return course;
}

export async function requireSectionOwner(sectionId: string, actor: Actor) {
  const section = await prisma.section.findUnique({ where: { id: sectionId }, include: { course: true } });
  if (!section) throw notFound("Section not found");
  if (!isStaffOf(actor, section.course.instructorId)) throw forbidden();
  return section;
}

export async function requireLessonOwner(lessonId: string, actor: Actor) {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, include: { section: { include: { course: true } } } });
  if (!lesson) throw notFound("Lesson not found");
  if (!isStaffOf(actor, lesson.section.course.instructorId)) throw forbidden();
  return lesson;
}

export async function getEnrollment(userId: string, courseId: string) {
  return prisma.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } } });
}

/** Instructor, admin, or enrolled student of a published course. */
export async function requireCourseAccess(courseId: string, actor: Actor) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw notFound("Course not found");
  if (isStaffOf(actor, course.instructorId)) return { course, enrollment: null, staff: true };
  const enrollment = await getEnrollment(actor.id, courseId);
  if (!enrollment || course.status !== "PUBLISHED") throw forbidden("Enroll in this course to access it");
  return { course, enrollment, staff: false };
}
