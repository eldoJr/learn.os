import { Router } from "express";
import { limiter } from "../../lib/rateLimit";
import { z } from "zod";
import { param } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { cached } from "../../lib/redis";
import { badRequest, forbidden, notFound } from "../../lib/errors";
import { isStaffOf, requireCourseAccess } from "../../lib/access";
import { chat, chatJson, clip } from "../../lib/ai";
import { questionSchema, toQuestionCreate } from "../../lib/quizzes";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const aiRouter = Router();

aiRouter.use(
  "/ai",
  requireAuth,
  limiter("ai", {
    windowMs: 60 * 60_000,
    limit: 30,
    keyGenerator: (req) => req.user!.id,
    message: { error: "AI rate limit reached, try again later" },
  }),
);

const lessonText = (l: { title: string; transcript: string | null; content: string | null }) => {
  const text = [l.transcript, l.content].filter(Boolean).join("\n\n");
  if (!text.trim()) throw badRequest("This lesson has no transcript or text to work from");
  return clip(text);
};

const loadLesson = (id: string) =>
  prisma.lesson.findUnique({ where: { id }, include: { section: { include: { course: true } } } });

/* ---------- Quiz generation (instructors) ---------- */

const quizGenBody = z.object({
  count: z.number().int().min(1).max(20).default(5),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  save: z.boolean().default(false),
  title: z.string().trim().min(2).max(160).optional(),
});

/**
 * Generates multiple-choice questions from a lesson. Returns a draft; with save=true it is stored as an
 * unpublished quiz so the instructor can review and edit before publishing.
 */
aiRouter.post("/ai/lessons/:id/quiz", requireRole("INSTRUCTOR", "ADMIN"), validate({ body: quizGenBody }), async (req, res) => {
  const lesson = await loadLesson(param(req, "id"));
  if (!lesson) throw notFound("Lesson not found");
  if (!isStaffOf(req.user, lesson.section.course.instructorId)) throw forbidden();
  const { count, difficulty, save, title } = req.body as z.infer<typeof quizGenBody>;

  const result = await chatJson(
    [
      {
        role: "system",
        content:
          "You write assessment questions for an online course. Use only facts present in the provided lesson material. " +
          'Reply with JSON only: {"questions":[{"type":"SINGLE_CHOICE"|"MULTIPLE_CHOICE"|"TRUE_FALSE","text":string,"explanation":string,' +
          '"options":[{"text":string,"isCorrect":boolean}]}]}. SINGLE_CHOICE has 4 options and exactly 1 correct. ' +
          "MULTIPLE_CHOICE has 4-5 options and 2 or more correct. TRUE_FALSE has the options True and False with exactly 1 correct. " +
          "Randomize which option is correct. Keep explanations to one sentence.",
      },
      { role: "user", content: `Lesson: ${lesson.title}\nDifficulty: ${difficulty}\nWrite ${count} questions.\n\nMaterial:\n${lessonText(lesson)}` },
    ],
    z.object({ questions: z.array(questionSchema).min(1) }),
    { maxTokens: 4000 },
  );
  const questions = result.questions.slice(0, count);

  if (!save) return res.json({ questions });
  const quiz = await prisma.quiz.create({
    data: {
      title: title ?? `${lesson.title}: quiz`,
      courseId: lesson.section.courseId,
      lessonId: lesson.id,
      aiGenerated: true,
      published: false,
      questions: { create: toQuestionCreate(questions) },
    },
    include: { questions: { orderBy: { position: "asc" }, include: { options: true } } },
  });
  res.status(201).json(quiz);
});

/* ---------- Summaries ---------- */

const SUMMARY_SYSTEM =
  "You summarize course material for students. Write clear, accurate Markdown: a 2-3 sentence overview, then 3-6 bullet key takeaways. " +
  "Use only the provided material. No preamble.";

/** Lesson summary: cached in the DB; `?refresh=1` regenerates (instructors only). */
aiRouter.post("/ai/lessons/:id/summary", async (req, res) => {
  const lesson = await loadLesson(param(req, "id"));
  if (!lesson) throw notFound("Lesson not found");
  const course = lesson.section.course;
  const isStaff = isStaffOf(req.user, course.instructorId);
  if (!isStaff) {
    const enrolled = await prisma.enrollment.findUnique({ where: { userId_courseId: { userId: req.user!.id, courseId: course.id } } });
    if (!enrolled || course.status !== "PUBLISHED") throw forbidden("Enroll in this course to use this");
  }
  const refresh = req.query.refresh === "1" && isStaff;
  if (lesson.aiSummary && !refresh) return res.json({ summary: lesson.aiSummary, cached: true });
  const summary = await chat(
    [
      { role: "system", content: SUMMARY_SYSTEM },
      { role: "user", content: `Lesson: ${lesson.title}\n\n${lessonText(lesson)}` },
    ],
    { maxTokens: 700 },
  );
  await prisma.lesson.update({ where: { id: lesson.id }, data: { aiSummary: summary } });
  res.json({ summary, cached: false });
});

/** Course summary built from lesson titles and cached lesson summaries. Staff may regenerate. */
aiRouter.post("/ai/courses/:id/summary", async (req, res) => {
  const { course, staff: isStaff } = await requireCourseAccess(param(req, "id"), req.user!);
  const refresh = req.query.refresh === "1" && isStaff;
  if (course.aiSummary && !refresh) return res.json({ summary: course.aiSummary, cached: true });

  const sections = await prisma.section.findMany({
    where: { courseId: course.id },
    orderBy: { position: "asc" },
    include: { lessons: { orderBy: { position: "asc" }, select: { title: true, aiSummary: true, content: true } } },
  });
  const outline = sections
    .map((s) => `## ${s.title}\n` + s.lessons.map((l) => `- ${l.title}${l.aiSummary ? `: ${l.aiSummary.replace(/\s+/g, " ").slice(0, 300)}` : l.content ? `: ${l.content.replace(/\s+/g, " ").slice(0, 200)}` : ""}`).join("\n"))
    .join("\n");
  if (!outline.trim()) throw badRequest("This course has no content yet");

  const summary = await chat(
    [
      { role: "system", content: SUMMARY_SYSTEM + " Also state who the course is for and what students will be able to do afterwards." },
      { role: "user", content: `Course: ${course.title}\n${course.summary}\n\nOutline:\n${clip(outline, 10_000)}` },
    ],
    { maxTokens: 800 },
  );
  await prisma.course.update({ where: { id: course.id }, data: { aiSummary: summary } });
  res.json({ summary, cached: false });
});

/* ---------- Personalized recommendations ---------- */

const recSchema = z.object({ recommendations: z.array(z.object({ courseId: z.string(), reason: z.string().max(300) })).max(10) });

aiRouter.get("/ai/recommendations", async (req, res) => {
  const userId = req.user!.id;
  const data = await cached(`recs:${userId}`, 3600, async () => {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId },
      include: { course: { select: { title: true, level: true, category: { select: { name: true } } } } },
    });
    const enrolledIds = enrollments.map((e) => e.courseId);
    const candidates = await prisma.course.findMany({
      where: { status: "PUBLISHED", id: { notIn: enrolledIds }, instructorId: { not: userId } },
      select: { id: true, title: true, summary: true, level: true, category: { select: { name: true } }, _count: { select: { enrollments: true } } },
      orderBy: { enrollments: { _count: "desc" } },
      take: 30,
    });
    if (!candidates.length) return { source: "none", items: [] as { course: unknown; reason: string }[] };

    const attempts = await prisma.quizAttempt.findMany({ where: { userId }, select: { score: true, quiz: { select: { course: { select: { title: true } } } } } });
    const profile = enrollments.length
      ? enrollments.map((e) => `- ${e.course.title} (${e.course.category?.name ?? "General"}, ${e.course.level})${e.completedAt ? " completed" : ""}`).join("\n")
      : "(new student, no enrollments yet)";
    const avg = attempts.length ? Math.round(attempts.reduce((a, b) => a + b.score, 0) / attempts.length) : null;

    const byId = new Map(candidates.map((c) => [c.id, c]));
    const fallback = () => ({
      source: "popular",
      items: candidates.slice(0, 5).map((c) => ({ course: c, reason: "Popular with other students" })),
    });

    try {
      const out = await chatJson(
        [
          {
            role: "system",
            content:
              'You recommend courses. Choose up to 5 from the candidate list that best fit the student\'s history and a sensible next level. ' +
              'Reply with JSON only: {"recommendations":[{"courseId":string,"reason":string}]}. Reasons are one short sentence addressed to the student. Use only candidate ids.',
          },
          {
            role: "user",
            content:
              `Student history:\n${profile}\nAverage quiz score: ${avg ?? "n/a"}\n\nCandidates:\n` +
              candidates.map((c) => `${c.id} | ${c.title} | ${c.category?.name ?? "General"} | ${c.level} | ${c.summary.slice(0, 120)}`).join("\n"),
          },
        ],
        recSchema,
        { maxTokens: 900 },
      );
      const items = out.recommendations.filter((r) => byId.has(r.courseId)).slice(0, 5).map((r) => ({ course: byId.get(r.courseId)!, reason: r.reason }));
      return items.length ? { source: "ai", items } : fallback();
    } catch {
      return fallback();
    }
  });
  res.json(data);
});
