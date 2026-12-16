import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import type { Role } from "@prisma/client";
import { config } from "../config";

export type AccessPayload = { sub: string; role: Role };

export const signAccess = (p: AccessPayload) =>
  jwt.sign(p, config.JWT_ACCESS_SECRET, { expiresIn: config.ACCESS_TTL as jwt.SignOptions["expiresIn"] });

export const verifyAccess = (token: string) => jwt.verify(token, config.JWT_ACCESS_SECRET) as AccessPayload;

/** Refresh tokens are opaque random strings; only a SHA-256 hash is stored. */
export const newRefreshToken = () => crypto.randomBytes(48).toString("base64url");
export const hashToken = (t: string) => crypto.createHash("sha256").update(t).digest("hex");
