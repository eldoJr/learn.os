import { Router } from "express";
import { z } from "zod";
import { param } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { badRequest, forbidden, notFound } from "../../lib/errors";
import { isStaffOf, requireCourseAccess, requireCourseOwner } from "../../lib/access";
import { createSignedDownloadUrl, createSignedUploadUrl, newObjectPath } from "../../lib/storage";
import { requireAuth, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const assignmentsRouter = Router();
const staff = [requireRole("INSTRUCTOR", "ADMIN")];

async function requireAssignmentOwner(id: string, actor: NonNullable<Express.Request["user"]>) {
  const a = await prisma.assignment.findUnique({ where: { id }, include: { course: true } });
  if (!a) throw notFound("Assignment not found");
  if (!isStaffOf(actor, a.course.instructorId)) throw forbidden();
  return a;
}

const body = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(10_000),
  dueAt: z.coerce.date().nullish(),
  maxPoints: z.number().int().min(1).max(1000).default(100),
  published: z.boolean().default(false),
});

assignmentsRouter.post("/courses/:id/assignments", requireAuth, ...staff, validate({ body }), async (req, res) => {
  const courseId = param(req, "id");
  await requireCourseOwner(courseId, req.user!);
  res.status(201).json(await prisma.assignment.create({ data: { ...req.body, courseId } }));
});

assignmentsRouter.patch("/assignments/:id", requireAuth, ...staff, validate({ body: body.partial() }), async (req, res) => {
  const a = await requireAssignmentOwner(param(req, "id"), req.user!);
  res.json(await prisma.assignment.update({ where: { id: a.id }, data: req.body }));
});

assignmentsRouter.delete("/assignments/:id", requireAuth, ...staff, async (req, res) => {
  const a = await requireAssignmentOwner(param(req, "id"), req.user!);
  await prisma.assignment.delete({ where: { id: a.id } });
  res.status(204).end();
});

/** Staff: all assignments with submission counts. Students: published ones with their own submission. */
assignmentsRouter.get("/courses/:id/assignments", requireAuth, async (req, res) => {
  const { course, staff: isStaff } = await requireCourseAccess(param(req, "id"), req.user!);
  if (isStaff) {
    return res.json(await prisma.assignment.findMany({ where: { courseId: course.id }, orderBy: { createdAt: "asc" }, include: { _count: { select: { submissions: true } } } }));
  }
  const rows = await prisma.assignment.findMany({
    where: { courseId: course.id, published: true },
    orderBy: { createdAt: "asc" },
    include: { submissions: { where: { userId: req.user!.id }, take: 1 } },
  });
  res.json(rows.map(({ submissions, ...a }) => ({ ...a, submission: submissions[0] ?? null })));
});

/** Signed upload URL for a submission file. The returned path is then passed to PUT /submission. */
assignmentsRouter.post("/assignments/:id/submission/upload-url", requireAuth, validate({ body: z.object({ filename: z.string().trim().min(1).max(200) }) }), async (req, res) => {
  const a = await prisma.assignment.findUnique({ where: { id: param(req, "id") } });
  if (!a || !a.published) throw notFound("Assignment not found");
  await requireCourseAccess(a.courseId, req.user!);
  const path = newObjectPath(`submissions/${a.id}/${req.user!.id}`, req.body.filename);
  res.json({ ...(await createSignedUploadUrl(path)), method: "PUT" });
});

const submitBody = z
  .object({ text: z.string().trim().max(50_000).optional(), filePath: z.string().max(500).optional() })
  .refine((b) => b.text || b.filePath, "Provide text or a file");

/** Create or replace a submission. Locked once graded. */
assignmentsRouter.put("/assignments/:id/submission", requireAuth, validate({ body: submitBody }), async (req, res) => {
  const a = await prisma.assignment.findUnique({ where: { id: param(req, "id") } });
  if (!a || !a.published) throw notFound("Assignment not found");
  const { enrollment, staff: isStaff } = await requireCourseAccess(a.courseId, req.user!);
  if (isStaff || !enrollment) throw forbidden("Only enrolled students can submit");
  const { text, filePath } = req.body as z.infer<typeof submitBody>;
  if (filePath && !filePath.startsWith(`submissions/${a.id}/${req.user!.id}/`)) throw badRequest("Invalid file path");
  const existing = await prisma.submission.findUnique({ where: { assignmentId_userId: { assignmentId: a.id, userId: req.user!.id } } });
  if (existing?.status === "GRADED") throw badRequest("This submission has already been graded");
  const data = { text: text ?? null, fileUrl: filePath ?? null, submittedAt: new Date() };
  const submission = await prisma.submission.upsert({
    where: { assignmentId_userId: { assignmentId: a.id, userId: req.user!.id } },
    update: data,
    create: { ...data, assignmentId: a.id, userId: req.user!.id },
  });
  res.json({ ...submission, late: !!a.dueAt && submission.submittedAt > a.dueAt });
});

assignmentsRouter.get("/assignments/:id/submissions", requireAuth, ...staff, async (req, res) => {
  const a = await requireAssignmentOwner(param(req, "id"), req.user!);
  const rows = await prisma.submission.findMany({
    where: { assignmentId: a.id },
    orderBy: { submittedAt: "desc" },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  res.json(
    await Promise.all(
      rows.map(async (s) => ({
        ...s,
        late: !!a.dueAt && s.submittedAt > a.dueAt,
        fileDownloadUrl: s.fileUrl ? await createSignedDownloadUrl(s.fileUrl).catch(() => null) : null,
      })),
    ),
  );
});

const gradeBody = z.object({ grade: z.number().int().min(0), feedback: z.string().trim().max(5000).optional() });

assignmentsRouter.put("/submissions/:id/grade", requireAuth, ...staff, validate({ body: gradeBody }), async (req, res) => {
  const s = await prisma.submission.findUnique({ where: { id: param(req, "id") }, include: { assignment: { include: { course: true } } } });
  if (!s) throw notFound("Submission not found");
  if (!isStaffOf(req.user, s.assignment.course.instructorId)) throw forbidden();
  if (req.body.grade > s.assignment.maxPoints) throw badRequest(`Grade cannot exceed ${s.assignment.maxPoints}`);
  res.json(await prisma.submission.update({ where: { id: s.id }, data: { grade: req.body.grade, feedback: req.body.feedback ?? null, status: "GRADED", gradedAt: new Date() } }));
});
