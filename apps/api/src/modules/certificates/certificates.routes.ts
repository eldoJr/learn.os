import { Router } from "express";
import PDFDocument from "pdfkit";
import { param } from "../../lib/http";
import { prisma } from "../../lib/prisma";
import { notFound } from "../../lib/errors";
import { config } from "../../config";
import { requireAuth } from "../../middleware/auth";

export const certificatesRouter = Router();

const include = {
  user: { select: { name: true } },
  course: { select: { title: true, slug: true, instructor: { select: { name: true } } } },
};

certificatesRouter.get("/me/certificates", requireAuth, async (req, res) => {
  res.json(await prisma.certificate.findMany({ where: { userId: req.user!.id }, orderBy: { issuedAt: "desc" }, include }));
});

/** Public: anyone with the code can verify a certificate. */
certificatesRouter.get("/certificates/:code", async (req, res) => {
  const cert = await prisma.certificate.findUnique({ where: { code: param(req, "code").toUpperCase() }, include });
  if (!cert) throw notFound("Certificate not found");
  res.json({ valid: true, code: cert.code, issuedAt: cert.issuedAt, student: cert.user.name, course: cert.course.title, instructor: cert.course.instructor.name });
});

certificatesRouter.get("/certificates/:code/pdf", async (req, res) => {
  const cert = await prisma.certificate.findUnique({ where: { code: param(req, "code").toUpperCase() }, include });
  if (!cert) throw notFound("Certificate not found");

  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 50 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="certificate-${cert.code}.pdf"`);
  doc.pipe(res);

  const w = doc.page.width;
  doc.rect(30, 30, w - 60, doc.page.height - 60).lineWidth(1).stroke("#d4d4d8");
  doc.fillColor("#18181b").font("Helvetica").fontSize(12).text("LEARNOS", 0, 90, { align: "center", characterSpacing: 4 });
  doc.font("Helvetica-Bold").fontSize(34).text("Certificate of Completion", 0, 125, { align: "center" });
  doc.font("Helvetica").fontSize(13).fillColor("#52525b").text("This certifies that", 0, 205, { align: "center" });
  doc.font("Helvetica-Bold").fontSize(30).fillColor("#18181b").text(cert.user.name, 0, 235, { align: "center" });
  doc.font("Helvetica").fontSize(13).fillColor("#52525b").text("has successfully completed the course", 0, 290, { align: "center" });
  doc.font("Helvetica-Bold").fontSize(22).fillColor("#18181b").text(cert.course.title, 100, 320, { align: "center", width: w - 200 });
  doc.font("Helvetica").fontSize(11).fillColor("#52525b");
  doc.text(`Instructor: ${cert.course.instructor.name}`, 0, 430, { align: "center" });
  doc.text(`Issued ${cert.issuedAt.toISOString().slice(0, 10)}  ·  Certificate ${cert.code}`, 0, 450, { align: "center" });
  doc.fontSize(9).text(`Verify at ${config.WEB_ORIGIN.split(",")[0]}/verify/${cert.code}`, 0, 475, { align: "center" });
  doc.end();
});
