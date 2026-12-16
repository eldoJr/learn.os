import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { config } from "./config";
import { authRouter } from "./modules/auth/auth.routes";
import { categoriesRouter, coursesRouter } from "./modules/courses/courses.routes";
import { curriculumRouter } from "./modules/curriculum/curriculum.routes";
import { enrollmentsRouter } from "./modules/enrollments/enrollments.routes";
import { quizzesRouter } from "./modules/quizzes/quizzes.routes";
import { assignmentsRouter } from "./modules/assignments/assignments.routes";
import { certificatesRouter } from "./modules/certificates/certificates.routes";
import { aiRouter } from "./modules/ai/ai.routes";
import { adminRouter } from "./modules/admin/admin.routes";
import { prisma } from "./lib/prisma";
import { errorHandler, notFoundHandler } from "./middleware/error";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: config.WEB_ORIGIN.split(","), credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  if (config.NODE_ENV !== "test") app.use(morgan("dev"));

  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.get("/health/ready", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ ok: true });
    } catch {
      res.status(503).json({ ok: false });
    }
  });
  app.use("/api/auth", authRouter);

  app.use("/api/categories", categoriesRouter);
  app.use("/api/courses", coursesRouter);
  app.use("/api", curriculumRouter);
  app.use("/api", certificatesRouter);
  app.use("/api", enrollmentsRouter);

  app.use("/api", quizzesRouter);
  app.use("/api", assignmentsRouter);

  app.use("/api", aiRouter);
  app.use("/api/admin", adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
