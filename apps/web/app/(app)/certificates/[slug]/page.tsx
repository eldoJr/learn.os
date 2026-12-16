import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COURSES, getCourse } from "@/lib/mock";
import { CertificateView } from "./certificate-view";

export function generateStaticParams() {
  return COURSES.map((c) => ({ slug: c.slug }));
}

export const metadata: Metadata = { title: "Certificate" };

export default async function CertificatePage({ params }: PageProps<"/certificates/[slug]">) {
  const { slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();
  return <CertificateView course={course} />;
}
