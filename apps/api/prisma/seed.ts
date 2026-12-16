import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const categories = ["Programming", "Data Science", "Design", "Business", "Languages"];
  for (const name of categories) {
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    await prisma.category.upsert({ where: { slug }, update: {}, create: { name, slug } });
  }
  const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!";
  await prisma.user.upsert({
    where: { email: "admin@learnos.dev" },
    update: {},
    create: { email: "admin@learnos.dev", name: "Admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log("Seeded categories and admin@learnos.dev");
}

main().finally(() => prisma.$disconnect());
