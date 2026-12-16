import { Router } from "express";
import { z } from "zod";
import { param } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { badRequest } from "../../lib/errors";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("ADMIN"));

adminRouter.get("/stats", async (_req, res) => {
  const [users, students, instructors, courses, published, enrollments, certificates] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "INSTRUCTOR" } }),
    prisma.course.count(),
    prisma.course.count({ where: { status: "PUBLISHED" } }),
    prisma.enrollment.count(),
    prisma.certificate.count(),
  ]);
  res.json({ users, students, instructors, courses, published, enrollments, certificates });
});

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(["STUDENT", "INSTRUCTOR", "ADMIN"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

adminRouter.get("/users", validate({ query: listQuery }), async (_req, res) => {
  const { q, role, page, limit } = res.locals.query as z.infer<typeof listQuery>;
  const where = {
    ...(role && { role }),
    ...(q && { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }] }),
  };
  const [items, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit, select: { id: true, name: true, email: true, role: true, createdAt: true } }),
    prisma.user.count({ where }),
  ]);
  res.json({ items, total, page, limit });
});

adminRouter.patch("/users/:id/role", validate({ body: z.object({ role: z.enum(["STUDENT", "INSTRUCTOR", "ADMIN"]) }) }), async (req, res) => {
  const id = param(req, "id");
  if (id === req.user!.id) throw badRequest("You cannot change your own role");
  res.json(await prisma.user.update({ where: { id }, data: { role: req.body.role }, select: { id: true, name: true, email: true, role: true } }));
});

adminRouter.post("/courses/:id/archive", async (req, res) => {
  res.json(await prisma.course.update({ where: { id: param(req, "id") }, data: { status: "ARCHIVED" } }));
});
