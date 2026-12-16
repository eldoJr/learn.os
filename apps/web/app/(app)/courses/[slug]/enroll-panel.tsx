"use client";

import Link from "next/link";
import { ProgressBar } from "@/components/course-ui";
import { buttonClass } from "@/components/button-class";
import { Button } from "@/components/ui";
import { courseProgress, enroll, nextLesson, useProgress } from "@/lib/progress";

export function EnrollPanel({ slug, firstLessonId }: { slug: string; firstLessonId: string }) {
  const p = useProgress();
  const enrolled = p.enrolled.includes(slug);
  const { pct, done, total } = courseProgress(p, slug);
  const next = nextLesson(p, slug);

  const linkCls = buttonClass("contained", "large", "w-full");

  return (
    <div className="flex flex-col gap-lv6 p-lv7">
      {enrolled ? (
        <>
          <div>
            <ProgressBar pct={pct} label="Your progress" />
            <p className="mt-1 text-xs text-ink-sub">
              {done} of {total} lessons complete
            </p>
          </div>
          {next ? (
            <Link href={`/learn/${slug}/${next.id}`} className={linkCls}>
              {done === 0 ? "Start course" : "Continue"}
            </Link>
          ) : (
            <Link href={`/certificates/${slug}`} className={linkCls}>
              View certificate
            </Link>
          )}
        </>
      ) : (
        <>
          <p className="text-xl font-bold">Free</p>
          <Button
            type="button"
            size="large"
            onClick={() => {
              enroll(slug);
            }}
          >
            Enroll now
          </Button>
          <Link href={`/learn/${slug}/${firstLessonId}`} className="text-center text-sm font-bold text-accent-text hover:underline">
            Preview first lesson
          </Link>
        </>
      )}
      <ul className="flex flex-col gap-lv1 border-t border-line pt-lv6 text-sm text-ink-sub">
        <li>Video, readings, quizzes and assignments</li>
        <li>Progress saved automatically</li>
        <li>Certificate on completion</li>
      </ul>
    </div>
  );
}
