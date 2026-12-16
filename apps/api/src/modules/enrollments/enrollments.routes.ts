import { param } from "../../lib/http";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { badRequest, forbidden, notFound } from "../../lib/errors";
import { courseProgress, recalculateCompletion } from "../../lib/progress";
import { requireAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const enrollmentsRouter = Router();

enrollmentsRouter.post("/courses/:id/enroll", requireAuth, async (req, res) => {
  const course = await prisma.course.findUnique({ where: { id: param(req, "id") } });
  if (!course || course.status !== "PUBLISHED") throw notFound("Course not found");
  if (course.instructorId === req.user!.id) throw badRequest("You cannot enroll in your own course");
  const enrollment = await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: req.user!.id, courseId: course.id } },
    update: {},
    create: { userId: req.user!.id, courseId: course.id },
  });
  res.status(201).json(enrollment);
});

enrollmentsRouter.delete("/courses/:id/enroll", requireAuth, async (req, res) => {
  await prisma.enrollment.deleteMany({ where: { userId: req.user!.id, courseId: param(req, "id") } });
  res.status(204).end();
});

/** My learning: enrolled courses with progress and the next lesson to resume. */
enrollmentsRouter.get("/me/enrollments", requireAuth, async (req, res) => {
  const rows = await prisma.enrollment.findMany({
    where: { userId: req.user!.id },
    orderBy: { enrolledAt: "desc" },
    include: {
      course: {
        select: { id: true, title: true, slug: true, thumbnailUrl: true, level: true, instructor: { select: { name: true } } },
      },
    },
  });
  const result = await Promise.all(
    rows.map(async (e) => {
      const progress = await courseProgress(e.id, e.courseId);
      const done = await prisma.lessonProgress.findMany({ where: { enrollmentId: e.id, completed: true }, select: { lessonId: true } });
      const next = await prisma.lesson.findFirst({
        where: { section: { courseId: e.courseId }, id: { notIn: done.map((d) => d.lessonId) } },
        orderBy: [{ section: { position: "asc" } }, { position: "asc" }],
        select: { id: true, title: true },
      });
      return { enrollmentId: e.id, enrolledAt: e.enrolledAt, completedAt: e.completedAt, course: e.course, ...progress, nextLesson: next };
    }),
  );
  res.json(result);
});

/** Per-lesson progress for one enrolled course. */
enrollmentsRouter.get("/courses/:id/progress", requireAuth, async (req, res) => {
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: req.user!.id, courseId: param(req, "id") } },
    include: { progress: true },
  });
  if (!enrollment) throw notFound("Not enrolled");
  res.json({ ...(await courseProgress(enrollment.id, param(req, "id"))), completedAt: enrollment.completedAt, lessons: enrollment.progress });
});

const progressBody = z.object({
  completed: z.boolean().optional(),
  positionSeconds: z.number().int().min(0).max(86_400).optional(),
});

enrollmentsRouter.put("/lessons/:id/progress", requireAuth, validate({ body: progressBody }), async (req, res) => {
  const lesson = await prisma.lesson.findUnique({ where: { id: param(req, "id") }, include: { section: true } });
  if (!lesson) throw notFound("Lesson not found");
  const courseId = lesson.section.courseId;
  const enrollment = await prisma.enrollment.findUnique({ where: { userId_courseId: { userId: req.user!.id, courseId } } });
  if (!enrollment) throw forbidden("Not enrolled");
  const data = req.body as z.infer<typeof progressBody>;
  const row = await prisma.lessonProgress.upsert({
    where: { enrollmentId_lessonId: { enrollmentId: enrollment.id, lessonId: lesson.id } },
    update: data,
    create: { enrollmentId: enrollment.id, lessonId: lesson.id, ...data },
  });
  const courseComplete = await recalculateCompletion(req.user!.id, courseId);
  res.json({ lesson: row, course: { ...(await courseProgress(enrollment.id, courseId)), complete: courseComplete } });
});
