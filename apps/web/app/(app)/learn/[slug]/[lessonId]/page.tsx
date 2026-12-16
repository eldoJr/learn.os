import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allLessons, COURSES, getCourse } from "@/lib/mock";
import { LessonView } from "./lesson-view";

export function generateStaticParams() {
  return COURSES.flatMap((c) => allLessons(c).map((l) => ({ slug: c.slug, lessonId: l.id })));
}

export async function generateMetadata({ params }: PageProps<"/learn/[slug]/[lessonId]">): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const lesson = getCourse(slug) && allLessons(getCourse(slug)!).find((l) => l.id === lessonId);
  return { title: lesson?.title ?? "Lesson" };
}

export default async function LessonPage({ params }: PageProps<"/learn/[slug]/[lessonId]">) {
  const { slug, lessonId } = await params;
  const course = getCourse(slug);
  const lesson = course && allLessons(course).find((l) => l.id === lessonId);
  if (!course || !lesson) notFound();
  return <LessonView course={course} lessonId={lesson.id} />;
}
