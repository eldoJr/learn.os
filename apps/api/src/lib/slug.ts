import crypto from "node:crypto";

export function slugify(s: string) {
  const base = s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
  return base || "course";
}

export const withSuffix = (slug: string) => `${slug}-${crypto.randomBytes(3).toString("hex")}`;
