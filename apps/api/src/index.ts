import { createApp } from "./app";
import { config } from "./config";
import { prisma } from "./lib/prisma";
import { redis } from "./lib/redis";

const app = createApp();
redis.connect().catch(() => console.warn("[redis] unavailable, caching disabled"));

const server = app.listen(config.PORT, () => console.log(`LearnOS API on :${config.PORT}`));

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  redis.disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
