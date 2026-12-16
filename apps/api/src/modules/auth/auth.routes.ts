import { Router } from "express";
import type { Response } from "express";
import bcrypt from "bcryptjs";
import { limiter as makeLimiter } from "../../lib/rateLimit";
import { z } from "zod";
import { prisma } from "../../lib/prisma";
import { config, isProd } from "../../config";
import { conflict, unauthorized } from "../../lib/errors";
import { hashToken, newRefreshToken, signAccess } from "../../lib/tokens";
import { requireAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";

export const authRouter = Router();

const limiter = makeLimiter("auth", { windowMs: 15 * 60_000, limit: 50 });

const COOKIE = "learnos_rt";
const cookieOpts = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? "none" : "lax") as "none" | "lax",
  path: "/api/auth",
  maxAge: config.REFRESH_TTL_DAYS * 86_400_000,
};

const publicUser = (u: { id: string; email: string; name: string; role: string; avatarUrl: string | null }) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  avatarUrl: u.avatarUrl,
});

async function issueSession(res: Response, user: Parameters<typeof publicUser>[0] & { role: any }) {
  const token = newRefreshToken();
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(token),
      userId: user.id,
      expiresAt: new Date(Date.now() + config.REFRESH_TTL_DAYS * 86_400_000),
    },
  });
  res.cookie(COOKIE, token, cookieOpts);
  return { accessToken: signAccess({ sub: user.id, role: user.role }), user: publicUser(user) };
}

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(128),
  // Self-service signup may choose student or instructor; admins are created by seed/DB only.
  role: z.enum(["STUDENT", "INSTRUCTOR"]).default("STUDENT"),
});

authRouter.post("/register", limiter, validate({ body: registerSchema }), async (req, res) => {
  const { name, email, password, role } = req.body as z.infer<typeof registerSchema>;
  if (await prisma.user.findUnique({ where: { email } })) throw conflict("Email already registered");
  const user = await prisma.user.create({
    data: { name, email, role, passwordHash: await bcrypt.hash(password, 12) },
  });
  res.status(201).json(await issueSession(res, user));
});

const loginSchema = z.object({ email: z.string().trim().toLowerCase().pipe(z.email()), password: z.string().min(1) });

authRouter.post("/login", limiter, validate({ body: loginSchema }), async (req, res) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !ok) throw unauthorized("Invalid email or password");
  res.json(await issueSession(res, user));
});

/** Rotates the refresh token: the old one is deleted, a new one is issued. */
authRouter.post("/refresh", async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (!token) throw unauthorized();
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
  if (!row || row.expiresAt < new Date()) {
    res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
    throw unauthorized("Session expired");
  }
  await prisma.refreshToken.delete({ where: { id: row.id } });
  res.json(await issueSession(res, row.user));
});

authRouter.post("/logout", async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (token) await prisma.refreshToken.deleteMany({ where: { tokenHash: hashToken(token) } });
  res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
  res.status(204).end();
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) throw unauthorized();
  res.json({ user: { ...publicUser(user), bio: user.bio } });
});

const profileBody = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(1000).nullish(),
  avatarUrl: z.url().nullish(),
});

authRouter.patch("/me", requireAuth, validate({ body: profileBody }), async (req, res) => {
  const user = await prisma.user.update({ where: { id: req.user!.id }, data: req.body });
  res.json({ user: { ...publicUser(user), bio: user.bio } });
});

const passwordBody = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(128) });

/** Changes the password and signs out every other session. */
authRouter.post("/password", requireAuth, limiter, validate({ body: passwordBody }), async (req, res) => {
  const { currentPassword, newPassword } = req.body as z.infer<typeof passwordBody>;
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) throw unauthorized("Current password is incorrect");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 12) } });
  await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
  res.json(await issueSession(res, user));
});
