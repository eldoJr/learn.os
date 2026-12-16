import { param } from "../../lib/http";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { badRequest, forbidden, notFound } from "../../lib/errors";
import { isStaffOf, requireCourseOwner, requireLessonOwner, requireSectionOwner } from "../../lib/access";
import { createSignedDownloadUrl, createSignedUploadUrl, newObjectPath, removeObject } from "../../lib/storage";
import { optionalAuth, requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const curriculumRouter = Router();
const staff = [requireAuth, requireRole("INSTRUCTOR", "ADMIN")];

/* ---------- Sections ---------- */

const sectionBody = z.object({ title: z.string().trim().min(2).max(120) });

curriculumRouter.post("/courses/:id/sections", ...staff, validate({ body: sectionBody }), async (req, res) => {
  await requireCourseOwner(param(req, "id"), req.user!);
  const last = await prisma.section.aggregate({ where: { courseId: param(req, "id") }, _max: { position: true } });
  const section = await prisma.section.create({
    data: { title: req.body.title, courseId: param(req, "id"), position: (last._max.position ?? -1) + 1 },
  });
  res.status(201).json(section);
});

curriculumRouter.patch("/sections/:id", ...staff, validate({ body: sectionBody }), async (req, res) => {
  await requireSectionOwner(param(req, "id"), req.user!);
  res.json(await prisma.section.update({ where: { id: param(req, "id") }, data: { title: req.body.title } }));
});

curriculumRouter.delete("/sections/:id", ...staff, async (req, res) => {
  await requireSectionOwner(param(req, "id"), req.user!);
  await prisma.section.delete({ where: { id: param(req, "id") } });
  res.status(204).end();
});

const orderBody = z.object({ ids: z.array(z.string()).min(1) });

/** Body: the complete ordered list of section ids for the course. */
curriculumRouter.put("/courses/:id/sections/order", ...staff, validate({ body: orderBody }), async (req, res) => {
  await requireCourseOwner(param(req, "id"), req.user!);
  const ids: string[] = req.body.ids;
  const existing = await prisma.section.findMany({ where: { courseId: param(req, "id") }, select: { id: true } });
  if (existing.length !== ids.length || !existing.every((s) => ids.includes(s.id))) throw badRequest("ids must list every section exactly once");
  await prisma.$transaction(ids.map((id, position) => prisma.section.update({ where: { id }, data: { position } })));
  res.status(204).end();
});

/** Body: the complete ordered list of lesson ids for the section. */
curriculumRouter.put("/sections/:id/lessons/order", ...staff, validate({ body: orderBody }), async (req, res) => {
  await requireSectionOwner(param(req, "id"), req.user!);
  const ids: string[] = req.body.ids;
  const existing = await prisma.lesson.findMany({ where: { sectionId: param(req, "id") }, select: { id: true } });
  if (existing.length !== ids.length || !existing.every((l) => ids.includes(l.id))) throw badRequest("ids must list every lesson exactly once");
  await prisma.$transaction(ids.map((id, position) => prisma.lesson.update({ where: { id }, data: { position } })));
  res.status(204).end();
});

/* ---------- Lessons ---------- */

const lessonBody = z.object({
  title: z.string().trim().min(2).max(160),
  type: z.enum(["VIDEO", "TEXT", "FILE"]).default("VIDEO"),
  content: z.string().max(100_000).nullish(),
  fileUrl: z.url().nullish(),
  durationSeconds: z.number().int().min(0).max(86_400).nullish(),
  transcript: z.string().max(500_000).nullish(),
  isPreview: z.boolean().default(false),
});

curriculumRouter.post("/sections/:id/lessons", ...staff, validate({ body: lessonBody }), async (req, res) => {
  await requireSectionOwner(param(req, "id"), req.user!);
  const last = await prisma.lesson.aggregate({ where: { sectionId: param(req, "id") }, _max: { position: true } });
  const lesson = await prisma.lesson.create({
    data: { ...req.body, sectionId: param(req, "id"), position: (last._max.position ?? -1) + 1 },
  });
  res.status(201).json(lesson);
});

curriculumRouter.patch("/lessons/:id", ...staff, validate({ body: lessonBody.partial() }), async (req, res) => {
  await requireLessonOwner(param(req, "id"), req.user!);
  // Changing the transcript or content invalidates the cached AI summary.
  const stale = "transcript" in req.body || "content" in req.body ? { aiSummary: null } : {};
  res.json(await prisma.lesson.update({ where: { id: param(req, "id") }, data: { ...req.body, ...stale } }));
});

curriculumRouter.delete("/lessons/:id", ...staff, async (req, res) => {
  const lesson = await requireLessonOwner(param(req, "id"), req.user!);
  await prisma.lesson.delete({ where: { id: lesson.id } });
  if (lesson.videoPath) await removeObject(lesson.videoPath);
  res.status(204).end();
});

const uploadBody = z.object({
  filename: z.string().trim().min(1).max(200),
  contentType: z.string().regex(/^video\/(mp4|webm|quicktime|x-matroska)$/, "Unsupported video type"),
});

/** Step 1 of upload: returns a signed URL; the browser PUTs the file straight to storage. */
curriculumRouter.post("/lessons/:id/video/upload-url", ...staff, validate({ body: uploadBody }), async (req, res) => {
  const lesson = await requireLessonOwner(param(req, "id"), req.user!);
  const path = newObjectPath(`videos/${lesson.section.courseId}/${lesson.id}`, req.body.filename);
  const signed = await createSignedUploadUrl(path);
  const previous = lesson.videoPath;
  await prisma.lesson.update({ where: { id: lesson.id }, data: { videoPath: path, type: "VIDEO" } });
  if (previous) await removeObject(previous);
  res.json({ ...signed, method: "PUT", headers: { "Content-Type": req.body.contentType } });
});

/**
 * Lesson content for learning. Allowed for staff, enrolled students, or anyone for preview lessons
 * of published courses. Includes a short-lived signed video URL.
 */
curriculumRouter.get("/lessons/:id", optionalAuth, async (req, res) => {
  const lesson = await prisma.lesson.findUnique({
    where: { id: param(req, "id") },
    include: { section: { include: { course: true } } },
  });
  if (!lesson) throw notFound("Lesson not found");
  const course = lesson.section.course;
  const isStaff = isStaffOf(req.user, course.instructorId);
  let progress = null;
  if (!isStaff) {
    if (course.status !== "PUBLISHED") throw notFound("Lesson not found");
    const enrollment = req.user
      ? await prisma.enrollment.findUnique({ where: { userId_courseId: { userId: req.user.id, courseId: course.id } } })
      : null;
    if (!enrollment && !lesson.isPreview) throw forbidden("Enroll in this course to view this lesson");
    if (enrollment) {
      progress = await prisma.lessonProgress.findUnique({ where: { enrollmentId_lessonId: { enrollmentId: enrollment.id, lessonId: lesson.id } } });
    }
  }
  const { section, videoPath, transcript, ...rest } = lesson;
  res.json({
    ...rest,
    courseId: course.id,
    sectionId: section.id,
    transcript: isStaff ? transcript : undefined,
    videoUrl: videoPath ? await createSignedDownloadUrl(videoPath) : null,
    progress,
  });
});
