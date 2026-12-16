import crypto from "node:crypto";
import { prisma } from "./prisma";

const newCertCode = () => {
  const h = crypto.randomBytes(6).toString("hex").toUpperCase();
  return `LOS-${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8)}`;
};

/** Percentage of lessons completed for an enrollment. */
export async function courseProgress(enrollmentId: string, courseId: string) {
  const [total, done] = await Promise.all([
    prisma.lesson.count({ where: { section: { courseId } } }),
    prisma.lessonProgress.count({ where: { enrollmentId, completed: true, lesson: { section: { courseId } } } }),
  ]);
  return { totalLessons: total, completedLessons: done, percent: total ? Math.round((done / total) * 100) : 0 };
}

/**
 * A course is complete when every lesson is done and every published quiz has a passing attempt.
 * On first completion sets enrollment.completedAt and issues the certificate. Returns whether it is complete.
 */
export async function recalculateCompletion(userId: string, courseId: string) {
  const enrollment = await prisma.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } } });
  if (!enrollment) return false;
  const { totalLessons, completedLessons } = await courseProgress(enrollment.id, courseId);
  const quizzes = await prisma.quiz.findMany({ where: { courseId, published: true }, select: { id: true } });
  const passed = quizzes.length
    ? await prisma.quizAttempt.findMany({ where: { userId, passed: true, quizId: { in: quizzes.map((q) => q.id) } }, distinct: ["quizId"], select: { quizId: true } })
    : [];
  const complete = totalLessons > 0 && completedLessons === totalLessons && passed.length === quizzes.length;
  if (complete) {
    if (!enrollment.completedAt) await prisma.enrollment.update({ where: { id: enrollment.id }, data: { completedAt: new Date() } });
    await prisma.certificate.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: {},
      create: { userId, courseId, code: newCertCode() },
    });
  }
  return complete;
}
