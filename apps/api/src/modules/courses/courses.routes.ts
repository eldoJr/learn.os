import { param } from "../../lib/http";
import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { cached, invalidate } from "../../lib/redis";
import { badRequest, notFound } from "../../lib/errors";
import { isStaffOf, requireCourseOwner } from "../../lib/access";
import { slugify, withSuffix } from "../../lib/slug";
import { optionalAuth, requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const coursesRouter = Router();
export const categoriesRouter = Router();

categoriesRouter.get("/", async (_req, res) => {
  res.json(await cached("categories", 300, () => prisma.category.findMany({ orderBy: { name: "asc" } })));
});

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().optional(), // category slug
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const cardSelect = {
  id: true, title: true, slug: true, summary: true, thumbnailUrl: true, level: true, publishedAt: true,
  instructor: { select: { id: true, name: true, avatarUrl: true } },
  category: { select: { id: true, name: true, slug: true } },
  _count: { select: { enrollments: true } },
} satisfies Prisma.CourseSelect;

/** Public catalog of published courses. Cached 30s per query. */
coursesRouter.get("/", validate({ query: listQuery }), async (_req, res) => {
  const { q, category, level, page, limit } = res.locals.query as z.infer<typeof listQuery>;
  const where: Prisma.CourseWhereInput = {
    status: "PUBLISHED",
    ...(level && { level }),
    ...(category && { category: { slug: category } }),
    ...(q && { OR: [{ title: { contains: q, mode: "insensitive" } }, { summary: { contains: q, mode: "insensitive" } }] }),
  };
  const key = `catalog:${JSON.stringify({ q, category, level, page, limit })}`;
  const data = await cached(key, 30, async () => {
    const [items, total] = await Promise.all([
      prisma.course.findMany({ where, select: cardSelect, orderBy: { publishedAt: "desc" }, skip: (page - 1) * limit, take: limit }),
      prisma.course.count({ where }),
    ]);
    return { items, total, page, limit };
  });
  res.json(data);
});

/** Courses owned by the signed-in instructor (all statuses). */
coursesRouter.get("/mine", requireAuth, requireRole("INSTRUCTOR", "ADMIN"), async (req, res) => {
  const courses = await prisma.course.findMany({
    where: { instructorId: req.user!.id },
    orderBy: { updatedAt: "desc" },
    include: { category: true, _count: { select: { enrollments: true, sections: true } } },
  });
  res.json(courses);
});

/** Course detail with curriculum. Lesson bodies are not included here; see GET /api/lessons/:id. */
coursesRouter.get("/:slug", optionalAuth, async (req, res) => {
  const course = await prisma.course.findUnique({
    where: { slug: param(req, "slug") },
    include: {
      instructor: { select: { id: true, name: true, avatarUrl: true, bio: true } },
      category: true,
      _count: { select: { enrollments: true } },
      sections: {
        orderBy: { position: "asc" },
        include: {
          lessons: {
            orderBy: { position: "asc" },
            select: { id: true, title: true, type: true, position: true, durationSeconds: true, isPreview: true },
          },
        },
      },
    },
  });
  const staff = course && isStaffOf(req.user, course.instructorId);
  if (!course || (course.status !== "PUBLISHED" && !staff)) throw notFound("Course not found");
  const enrollment = req.user ? await prisma.enrollment.findUnique({ where: { userId_courseId: { userId: req.user.id, courseId: course.id } } }) : null;
  res.json({ ...course, enrolled: !!enrollment, canEdit: !!staff });
});

const courseBody = z.object({
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().min(20).max(10_000),
  thumbnailUrl: z.url().nullish(),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
  categoryId: z.string().nullish(),
});

async function checkCategory(id: string | null | undefined) {
  if (id && !(await prisma.category.findUnique({ where: { id } }))) throw badRequest("Unknown category");
}

coursesRouter.post("/", requireAuth, requireRole("INSTRUCTOR", "ADMIN"), validate({ body: courseBody }), async (req, res) => {
  const body = req.body as z.infer<typeof courseBody>;
  await checkCategory(body.categoryId);
  let slug = slugify(body.title);
  if (await prisma.course.findUnique({ where: { slug } })) slug = withSuffix(slug);
  const course = await prisma.course.create({ data: { ...body, slug, instructorId: req.user!.id } });
  res.status(201).json(course);
});

coursesRouter.patch("/:id", requireAuth, requireRole("INSTRUCTOR", "ADMIN"), validate({ body: courseBody.partial() }), async (req, res) => {
  await requireCourseOwner(param(req, "id"), req.user!);
  await checkCategory(req.body.categoryId);
  const course = await prisma.course.update({ where: { id: param(req, "id") }, data: req.body });
  res.json(course);
});

coursesRouter.delete("/:id", requireAuth, requireRole("INSTRUCTOR", "ADMIN"), async (req, res) => {
  await requireCourseOwner(param(req, "id"), req.user!);
  await prisma.course.delete({ where: { id: param(req, "id") } });
  res.status(204).end();
});

/** Publishing requires at least one lesson. */
coursesRouter.post("/:id/publish", requireAuth, requireRole("INSTRUCTOR", "ADMIN"), async (req, res) => {
  const existing = await requireCourseOwner(param(req, "id"), req.user!);
  const lessons = await prisma.lesson.count({ where: { section: { courseId: existing.id } } });
  if (!lessons) throw badRequest("Add at least one lesson before publishing");
  const course = await prisma.course.update({
    where: { id: existing.id },
    data: { status: "PUBLISHED", publishedAt: existing.publishedAt ?? new Date() },
  });
  res.json(course);
});

coursesRouter.post("/:id/unpublish", requireAuth, requireRole("INSTRUCTOR", "ADMIN"), async (req, res) => {
  await requireCourseOwner(param(req, "id"), req.user!);
  res.json(await prisma.course.update({ where: { id: param(req, "id") }, data: { status: "DRAFT" } }));
});

/** Instructor view: enrolled students with progress. */
coursesRouter.get("/:id/students", requireAuth, requireRole("INSTRUCTOR", "ADMIN"), async (req, res) => {
  await requireCourseOwner(param(req, "id"), req.user!);
  const total = await prisma.lesson.count({ where: { section: { courseId: param(req, "id") } } });
  const rows = await prisma.enrollment.findMany({
    where: { courseId: param(req, "id") },
    orderBy: { enrolledAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true } },
      _count: { select: { progress: { where: { completed: true } } } },
    },
  });
  res.json(
    rows.map((e) => ({
      userId: e.user.id,
      name: e.user.name,
      email: e.user.email,
      enrolledAt: e.enrolledAt,
      completedAt: e.completedAt,
      completedLessons: e._count.progress,
      totalLessons: total,
      percent: total ? Math.round((e._count.progress / total) * 100) : 0,
    })),
  );
});
