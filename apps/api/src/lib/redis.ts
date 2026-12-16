import Redis from "ioredis";
import { config } from "../config";

export const redis = new Redis(config.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});
let lastWarn = 0;
redis.on("error", (e) => {
  if (Date.now() - lastWarn > 30_000) {
    lastWarn = Date.now();
    console.warn("[redis]", e.message || "connection error (caching and shared rate limits disabled)");
  }
});

/** Cache helpers. Redis outages degrade to cache misses instead of failing requests. */
export async function cached<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
  try {
    const hit = await redis.get(key);
    if (hit) return JSON.parse(hit) as T;
  } catch {}
  const value = await load();
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {}
  return value;
}

export async function invalidate(...keys: string[]) {
  try {
    if (keys.length) await redis.del(...keys);
  } catch {}
}
