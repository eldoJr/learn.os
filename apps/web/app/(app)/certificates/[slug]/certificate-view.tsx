"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { Button, Logo } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import type { Course } from "@/lib/mock";
import { useProgress } from "@/lib/progress";

export function CertificateView({ course }: { course: Course }) {
  const { user } = useAuth();
  const p = useProgress();
  const date = p.completedAt[course.slug];

  if (!date) {
    return (
      <div className="rounded-2xl bg-surface p-lv11 text-center text-sm text-ink-sub shadow-card">
        Complete every lesson of {course.title} to unlock this certificate.{" "}
        <Link href={`/courses/${course.slug}`} className="font-bold text-accent-text hover:underline">
          Go to course
        </Link>
      </div>
    );
  }

  // Derived from user id + course so it is stable across renders. The API will issue real IDs.
  const code = `LOS-${course.slug.slice(0, 3).toUpperCase()}-${(user?.id ?? "x").replace(/\W/g, "").slice(0, 6).toUpperCase()}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/certificates" className="inline-flex items-center gap-1 text-xs text-ink-sub hover:text-ink">
          <Icon name="left" size={13} /> All certificates
        </Link>
        <Button type="button" onClick={() => window.print()}>
          <Icon name="print" size={14} className="mr-lv2" />
          Print or save as PDF
        </Button>
      </div>

      <div className="mx-auto w-full max-w-3xl rounded-2xl bg-surface p-lv4 shadow-raised print:shadow-none">
        <div className="flex aspect-[1.414/1] flex-col items-center justify-between rounded-xl border-2 border-accent px-8 py-10 text-center sm:px-16">
          <Logo />
          <div>
            <p className="text-sm font-bold text-accent-text">Certificate of completion</p>
            <p className="mt-6 text-xs text-ink-sub">This certifies that</p>
            <p className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{user?.name}</p>
            <p className="mt-4 text-xs text-ink-sub">has successfully completed</p>
            <p className="mt-2 text-base font-bold sm:text-lg">{course.title}</p>
          </div>
          <div className="flex w-full items-end justify-between text-left text-xs text-ink-sub">
            <div>
              <p className="font-medium text-ink">{date}</p>
              <p>Date completed</p>
            </div>
            <div className="text-center">
              <p className="font-medium text-ink">{course.instructor.name}</p>
              <p>Instructor</p>
            </div>
            <div className="text-right">
              <p className="font-mono font-medium text-ink">{code}</p>
              <p>Certificate ID</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
