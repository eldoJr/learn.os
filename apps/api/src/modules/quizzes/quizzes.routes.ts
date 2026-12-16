import { Router } from "express";
import { z } from "zod";
import { param } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { badRequest, forbidden, notFound } from "../../lib/errors";
import { isStaffOf, requireCourseAccess, requireCourseOwner } from "../../lib/access";
import { questionSchema, toQuestionCreate } from "../../lib/quizzes";
import { recalculateCompletion } from "../../lib/progress";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const quizzesRouter = Router();
const staff = [requireRole("INSTRUCTOR", "ADMIN")];

const quizInclude = { questions: { orderBy: { position: "asc" as const }, include: { options: true } } };

async function requireQuizOwner(quizId: string, actor: NonNullable<Express.Request["user"]>) {
  const quiz = await prisma.quiz.findUnique({ where: { id: quizId }, include: { course: true } });
  if (!quiz) throw notFound("Quiz not found");
  if (!isStaffOf(actor, quiz.course.instructorId)) throw forbidden();
  return quiz;
}

/** Strips answer keys for students. */
const hideAnswers = <T extends { questions: { explanation: string | null; options: { isCorrect: boolean }[] }[] }>(quiz: T) => ({
  ...quiz,
  questions: quiz.questions.map(({ explanation: _e, options, ...q }) => ({
    ...q,
    options: options.map(({ isCorrect: _c, ...o }) => o),
  })),
});

const createBody = z.object({
  title: z.string().trim().min(2).max(160),
  passingScore: z.number().int().min(1).max(100).default(70),
  lessonId: z.string().nullish(),
  questions: z.array(questionSchema).max(100).default([]),
});

quizzesRouter.post("/courses/:id/quizzes", requireAuth, ...staff, validate({ body: createBody }), async (req, res) => {
  const courseId = param(req, "id");
  await requireCourseOwner(courseId, req.user!);
  const { questions, lessonId, ...rest } = req.body as z.infer<typeof createBody>;
  if (lessonId && !(await prisma.lesson.findFirst({ where: { id: lessonId, section: { courseId } } }))) throw badRequest("Lesson not in this course");
  const quiz = await prisma.quiz.create({
    data: { ...rest, lessonId: lessonId ?? null, courseId, questions: { create: toQuestionCreate(questions) } },
    include: quizInclude,
  });
  res.status(201).json(quiz);
});

/** Staff see every quiz; students see published ones without answers. */
quizzesRouter.get("/courses/:id/quizzes", requireAuth, async (req, res) => {
  const { course, staff: isStaff } = await requireCourseAccess(param(req, "id"), req.user!);
  const quizzes = await prisma.quiz.findMany({
    where: { courseId: course.id, ...(isStaff ? {} : { published: true }) },
    orderBy: { createdAt: "asc" },
    select: { id: true, title: true, passingScore: true, published: true, aiGenerated: true, lessonId: true, _count: { select: { questions: true } } },
  });
  if (isStaff) return res.json(quizzes);
  const attempts = await prisma.quizAttempt.findMany({
    where: { userId: req.user!.id, quizId: { in: quizzes.map((q) => q.id) } },
    orderBy: { score: "desc" },
    select: { quizId: true, score: true, passed: true },
  });
  res.json(quizzes.map((q) => {
    const mine = attempts.filter((a) => a.quizId === q.id);
    return { ...q, attempts: mine.length, bestScore: mine[0]?.score ?? null, passed: mine.some((a) => a.passed) };
  }));
});

quizzesRouter.get("/quizzes/:id", requireAuth, async (req, res) => {
  const quiz = await prisma.quiz.findUnique({ where: { id: param(req, "id") }, include: quizInclude });
  if (!quiz) throw notFound("Quiz not found");
  const { staff: isStaff } = await requireCourseAccess(quiz.courseId, req.user!);
  if (isStaff) return res.json(quiz);
  if (!quiz.published) throw notFound("Quiz not found");
  res.json(hideAnswers(quiz));
});

const patchBody = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  passingScore: z.number().int().min(1).max(100).optional(),
  lessonId: z.string().nullish(),
  published: z.boolean().optional(),
});

quizzesRouter.patch("/quizzes/:id", requireAuth, ...staff, validate({ body: patchBody }), async (req, res) => {
  const quiz = await requireQuizOwner(param(req, "id"), req.user!);
  if (req.body.published) {
    if (!(await prisma.question.count({ where: { quizId: quiz.id } }))) throw badRequest("Add at least one question before publishing");
  }
  res.json(await prisma.quiz.update({ where: { id: quiz.id }, data: req.body, include: quizInclude }));
});

/** Replaces all questions (used by the editor and by AI-generated drafts). */
quizzesRouter.put("/quizzes/:id/questions", requireAuth, ...staff, validate({ body: z.object({ questions: z.array(questionSchema).min(1).max(100) }) }), async (req, res) => {
  const quiz = await requireQuizOwner(param(req, "id"), req.user!);
  await prisma.$transaction([
    prisma.question.deleteMany({ where: { quizId: quiz.id } }),
    prisma.quiz.update({ where: { id: quiz.id }, data: { questions: { create: toQuestionCreate(req.body.questions) } } }),
  ]);
  res.json(await prisma.quiz.findUnique({ where: { id: quiz.id }, include: quizInclude }));
});

quizzesRouter.delete("/quizzes/:id", requireAuth, ...staff, async (req, res) => {
  const quiz = await requireQuizOwner(param(req, "id"), req.user!);
  await prisma.quiz.delete({ where: { id: quiz.id } });
  res.status(204).end();
});

const attemptBody = z.object({ answers: z.record(z.string(), z.array(z.string()).max(8)) });

/** Grades server-side: a question scores only if the selected set equals the correct set. */
quizzesRouter.post("/quizzes/:id/attempts", requireAuth, validate({ body: attemptBody }), async (req, res) => {
  const quiz = await prisma.quiz.findUnique({ where: { id: param(req, "id") }, include: quizInclude });
  if (!quiz || !quiz.published) throw notFound("Quiz not found");
  const enrollment = await prisma.enrollment.findUnique({ where: { userId_courseId: { userId: req.user!.id, courseId: quiz.courseId } } });
  if (!enrollment) throw forbidden("Enroll in this course to take the quiz");
  const answers = req.body.answers as Record<string, string[]>;

  const results = quiz.questions.map((q) => {
    const correct = q.options.filter((o) => o.isCorrect).map((o) => o.id).sort();
    const picked = [...new Set(answers[q.id] ?? [])].sort();
    const ok = correct.length === picked.length && correct.every((id, i) => id === picked[i]);
    return { questionId: q.id, correct: ok, correctOptionIds: correct, selectedOptionIds: picked, explanation: q.explanation };
  });
  const score = quiz.questions.length ? Math.round((results.filter((r) => r.correct).length / quiz.questions.length) * 100) : 0;
  const passed = score >= quiz.passingScore;
  const attempt = await prisma.quizAttempt.create({ data: { quizId: quiz.id, userId: req.user!.id, score, passed, answers } });
  const courseComplete = passed ? await recalculateCompletion(req.user!.id, quiz.courseId) : false;
  res.status(201).json({ attemptId: attempt.id, score, passed, passingScore: quiz.passingScore, results, courseComplete });
});

/** Own attempts; staff get everyone's. */
quizzesRouter.get("/quizzes/:id/attempts", requireAuth, async (req, res) => {
  const quiz = await prisma.quiz.findUnique({ where: { id: param(req, "id") }, include: { course: true } });
  if (!quiz) throw notFound("Quiz not found");
  const isStaff = isStaffOf(req.user, quiz.course.instructorId);
  const attempts = await prisma.quizAttempt.findMany({
    where: { quizId: quiz.id, ...(isStaff ? {} : { userId: req.user!.id }) },
    orderBy: { createdAt: "desc" },
    select: { id: true, score: true, passed: true, createdAt: true, user: { select: { id: true, name: true } } },
  });
  res.json(attempts);
});
