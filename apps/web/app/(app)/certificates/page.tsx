"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { COURSES } from "@/lib/mock";
import { useProgress } from "@/lib/progress";

export default function CertificatesPage() {
  const p = useProgress();
  const earned = COURSES.filter((c) => p.completedAt[c.slug]);

  return (
    <div className="flex flex-col gap-lv8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Certificates</h1>
        <p className="mt-lv2 text-sm text-ink-sub">Awarded when you complete every lesson in a course.</p>
      </div>
      {earned.length ? (
        <ul className="grid gap-lv6 sm:grid-cols-2">
          {earned.map((c) => (
            <li key={c.slug} className="flex items-center gap-lv6 rounded-2xl bg-surface p-lv7 shadow-card">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-text-text">
                <Icon name="award" size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold">{c.title}</p>
                <p className="text-sm text-ink-sub">Completed {p.completedAt[c.slug]}</p>
              </div>
              <Link href={`/certificates/${c.slug}`} className="text-sm font-bold text-accent-text hover:underline">
                View
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl bg-surface p-lv11 text-center text-sm text-ink-sub shadow-card">
          No certificates yet. <Link href="/courses" className="font-bold text-accent-text hover:underline">Find a course</Link> to get started.
        </div>
      )}
    </div>
  );
}
