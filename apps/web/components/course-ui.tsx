import Link from "next/link";
import { courseMinutes, formatDuration, TONES, allLessons, type Course } from "@/lib/mock";
import { Icon } from "./icons";

/** Abstract cover art, deterministic per course tone. */
export function Cover({ tone, className = "" }: { tone: number; className?: string }) {
  const t = TONES[tone % TONES.length];
  const id = `p${tone}`;
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className={`block w-full ${className}`} aria-hidden>
      <rect width="320" height="180" fill={t.bg} />
      <defs>
        <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill={t.b} />
        </pattern>
      </defs>
      <rect width="320" height="180" fill={`url(#${id})`} opacity=".7" />
      <circle cx={210 + tone * 8} cy="96" r="58" fill={t.a} />
      <circle cx={210 + tone * 8} cy="96" r="36" fill={t.bg} />
      <rect x="40" y="48" width="84" height="84" rx="10" fill={t.b} />
      <rect x="40" y="48" width="84" height="84" rx="10" fill="none" stroke={t.a} strokeWidth="2" />
      <path d="M40 132 124 48" stroke={t.a} strokeWidth="2" />
    </svg>
  );
}

export function ProgressBar({ pct, label }: { pct: number; label?: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progress"}
      className="h-2 w-full overflow-hidden rounded-full bg-tint-2"
    >
      <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Spindle Rating: orange star, number beside it. */
export function Rating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-sub">
      <Icon name="star" size={13} className="fill-rating text-rating" />
      {value.toFixed(1)}
    </span>
  );
}

export function Meta({ icon, children }: { icon: "clock" | "users" | "star" | "book"; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-ink-sub">
      <Icon name={icon} size={13} />
      {children}
    </span>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-accent-soft px-lv4 py-px text-xs font-bold text-accent-text">{children}</span>;
}

export function CourseCard({ course, pct }: { course: Course; pct?: number }) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-surface shadow-card transition-shadow duration-300 hover:shadow-raised"
    >
      <Cover tone={course.tone} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col gap-lv3 p-lv6">
        <div className="flex items-center gap-lv3">
          <Tag>{course.category}</Tag>
          <span className="text-xs text-ink-faint">{course.level}</span>
        </div>
        <h3 className="text-base font-bold leading-snug group-hover:text-accent-text">{course.title}</h3>
        <p className="line-clamp-2 text-sm text-ink-sub">{course.subtitle}</p>
        <div className="mt-auto flex flex-col gap-lv3 pt-lv3">
          {pct === undefined ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Rating value={course.rating} />
              <Meta icon="clock">{formatDuration(courseMinutes(course))}</Meta>
              <Meta icon="book">{allLessons(course).length} lessons</Meta>
            </div>
          ) : (
            <>
              <ProgressBar pct={pct} label={`${course.title} progress`} />
              <span className="text-xs text-ink-sub">{pct === 100 ? "Completed" : `${pct}% complete`}</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

export const LESSON_ICON = { video: "video", reading: "file", quiz: "quiz", assignment: "file" } as const;
export const LESSON_LABEL = { video: "Video", reading: "Reading", quiz: "Quiz", assignment: "Assignment" } as const;
