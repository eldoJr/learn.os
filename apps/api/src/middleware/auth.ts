import type { NextFunction, Request, Response } from "express";
import type { Role } from "@prisma/client";
import { forbidden, unauthorized } from "../lib/errors";
import { verifyAccess } from "../lib/tokens";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: Role };
    }
  }
}

function read(req: Request) {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return null;
  try {
    const p = verifyAccess(h.slice(7));
    return { id: p.sub, role: p.role };
  } catch {
    return null;
  }
}

/** Attaches req.user when a valid token is present; never rejects. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const u = read(req);
  if (u) req.user = u;
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const u = read(req);
  if (!u) throw unauthorized();
  req.user = u;
  next();
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role)) throw forbidden();
    next();
  };
