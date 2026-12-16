import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { badRequest } from "../lib/errors";

type Parts = { body?: ZodType; query?: ZodType; params?: ZodType };

/** Validates and replaces req.body / req.params; parsed query is stored on res.locals.query. */
export const validate = (parts: Parts) => (req: Request, res: Response, next: NextFunction) => {
  for (const key of ["body", "params", "query"] as const) {
    const schema = parts[key];
    if (!schema) continue;
    const r = schema.safeParse(req[key]);
    if (!r.success) throw badRequest("Validation failed", r.error.issues);
    if (key === "query") res.locals.query = r.data;
    else (req as any)[key] = r.data;
  }
  next();
};
