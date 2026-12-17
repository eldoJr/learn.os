"use client";

import Link from "next/link";
import { Cover, CourseCard, ProgressBar } from "@/components/course-ui";
import { buttonClass } from "@/components/button-class";
import { Icon } from "@/components/icons";
import { StudyStreak } from "@/components/study-streak";
import { useAuth } from "@/lib/auth";
import { allLessons, COURSES, formatDuration } from "@/lib/mock";
import { courseProgress, enrolledCourses, nextLesson, setGoal, useProgress } from "@/lib/progress";

function Stat({ label, value, icon }: { label: string; value: string | number; icon: "book" | "check" | "clock" | "award" }) {
  return (
    <div className="flex items-center gap-lv6 rounded-2xl bg-surface p-lv6 shadow-card">
      <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-accent-text">
        <Icon name={icon} size={18} />
      </span>
      <div>
        <p className="text-xl font-bold leading-none">{value}</p>
        <p className="mt-lv2 text-xs text-ink-sub">{label}</p>
      </div>
    </div>
  );
}

function SectionTitle({ id, children, sub }: { id: string; children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-lv6">
      <h2 id={id} className="text-lg font-bold">
        {children}
      </h2>
      {sub && <p className="text-sm text-ink-sub">{sub}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const p = useProgress();
  const mine = enrolledCourses(p);
  const active = mine.filter((c) => courseProgress(p, c.slug).pct < 100);
  const finished = mine.filter((c) => courseProgress(p, c.slug).pct === 100);
  const resume = active[0];
  const resumeLesson = resume && nextLesson(p, resume.slug);
  const minutes = COURSES.flatMap(allLessons).filter((l) => p.done.includes(l.id)).reduce((n, l) => n + l.minutes, 0);
  const recommended = COURSES.filter((c) => !p.enrolled.includes(c.slug)).slice(0, 3);

  return (
    <div className="flex flex-col gap-lv10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.name.split(" ")[0]}</h1>
        <p className="mt-lv2 text-sm text-ink-sub">Pick up where you left off.</p>
      </div>

      {resume && resumeLesson && (
        <section aria-labelledby="resume-h" className="grid overflow-hidden rounded-2xl bg-surface shadow-card md:grid-cols-[17rem_1fr]">
          <Cover tone={resume.tone} className="h-full min-h-32" />
          <div className="flex flex-col gap-lv6 p-lv8">
            <div>
              <p id="resume-h" className="text-xs font-bold text-accent-text">
                Continue learning
              </p>
              <h2 className="mt-lv2 text-xl font-bold">{resume.title}</h2>
              <p className="mt-lv2 text-sm text-ink-sub">
                Next: {resumeLesson.title} · {formatDuration(resumeLesson.minutes)}
              </p>
            </div>
            <div className="max-w-sm">
              <ProgressBar pct={courseProgress(p, resume.slug).pct} label="Course progress" />
              <p className="mt-lv2 text-xs text-ink-sub">
                {courseProgress(p, resume.slug).done} of {courseProgress(p, resume.slug).total} lessons
              </p>
            </div>
            <Link href={`/learn/${resume.slug}/${resumeLesson.id}`} className={buttonClass("contained", "medium", "w-fit")}>
              <Icon name="play" size={13} />
              Resume lesson
            </Link>
          </div>
        </section>
      )}

      <div className="grid grid-cols-2 gap-lv6 lg:grid-cols-4">
        <Stat label="Courses enrolled" value={mine.length} icon="book" />
        <Stat label="Lessons completed" value={p.done.length} icon="check" />
        <Stat label="Time learned" value={formatDuration(minutes)} icon="clock" />
        <Stat label="Certificates" value={finished.length} icon="award" />
      </div>

      <section aria-labelledby="streak-h">
        <SectionTitle id="streak-h" sub="Finishing a lesson logs its minutes. A day counts from 20 minutes.">
          Your study activity
        </SectionTitle>
        <StudyStreak
          activity={p.activity}
          goal={p.goal}
          onGoalChange={setGoal}
          action={
            resume && resumeLesson ? (
              <Link href={`/learn/${resume.slug}/${resumeLesson.id}`} className={buttonClass("contained", "medium", "!bg-white !text-accent-text hover:!bg-accent-soft")}>
                <Icon name="play" size={13} />
                Study now
              </Link>
            ) : undefined
          }
        />
      </section>

      {active.length > 0 && (
        <section aria-labelledby="active-h">
          <SectionTitle id="active-h">In progress</SectionTitle>
          <div className="grid gap-lv8 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((c) => (
              <CourseCard key={c.slug} course={c} pct={courseProgress(p, c.slug).pct} />
            ))}
          </div>
        </section>
      )}

      {recommended.length > 0 && (
        <section aria-labelledby="rec-h">
          <div className="flex items-end justify-between">
            <SectionTitle id="rec-h" sub="Based on your enrolled courses.">
              Recommended for you
            </SectionTitle>
            <Link href="/courses" className="mb-lv6 text-sm font-bold text-accent-text hover:underline">
              Browse all
            </Link>
          </div>
          <div className="grid gap-lv8 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((c) => (
              <CourseCard key={c.slug} course={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
