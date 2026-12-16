import { Suspense } from "react";
import type { Metadata } from "next";
import { Catalog } from "./catalog";

export const metadata: Metadata = { title: "Browse courses" };

export default function CoursesPage() {
  return (
    <Suspense fallback={null}>
      <Catalog />
    </Suspense>
  );
}
