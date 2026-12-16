import type { RequestHandler } from "express";
import { rateLimit, type Options } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { redis } from "./redis";

/**
 * Rate limiter that uses Redis (shared across instances) when it is connected and falls back to
 * an in-memory counter otherwise. The Redis store is created on first use so a missing Redis
 * does not log errors at startup.
 */
export function limiter(prefix: string, opts: Partial<Options>): RequestHandler {
  const base: Partial<Options> = { standardHeaders: "draft-7", legacyHeaders: false, passOnStoreError: true, ...opts };
  const memory = rateLimit(base);
  let shared: RequestHandler | null = null;

  return (req, res, next) => {
    if (redis.status !== "ready") return memory(req, res, next);
    shared ??= rateLimit({
      ...base,
      store: new RedisStore({
        prefix: `rl:${prefix}:`,
        sendCommand: (...args: string[]) => redis.call(args[0], ...args.slice(1)) as Promise<any>,
      }),
    });
    return shared(req, res, next);
  };
}
