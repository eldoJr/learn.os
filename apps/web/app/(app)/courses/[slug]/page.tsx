import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cover, LESSON_ICON, LESSON_LABEL, Meta, Rating, Tag } from "@/components/course-ui";
import { Icon } from "@/components/icons";
import { allLessons, COURSES, courseMinutes, formatDuration, getCourse } from "@/lib/mock";
import { EnrollPanel } from "./enroll-panel";

export function generateStaticParams() {
  return COURSES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: getCourse(slug)?.title ?? "Course" };
}

export default async function CoursePage({ params }: PageProps<"/courses/[slug]">) {
  const { slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();
  const lessons = allLessons(course);

  return (
    <div className="grid gap-lv10 lg:grid-cols-[1fr_22rem]">
      <div className="flex min-w-0 flex-col gap-lv10">
        <header>
          <div className="mb-lv5 flex items-center gap-lv3 text-xs text-ink-faint">
            <Tag>{course.category}</Tag>
            <span>{course.level}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{course.title}</h1>
          <p className="mt-lv4 max-w-xl text-base text-ink-sub">{course.subtitle}</p>
          <div className="mt-lv4 flex flex-wrap items-center gap-x-4 gap-y-1">
            <Rating value={course.rating} />
            <Meta icon="users">{course.students.toLocaleString()} students</Meta>
            <Meta icon="clock">{formatDuration(courseMinutes(course))}</Meta>
            <Meta icon="book">{lessons.length} lessons</Meta>
          </div>
          <p className="mt-lv5 text-sm text-ink-sub">
            Taught by <span className="font-bold text-ink">{course.instructor.name}</span>, {course.instructor.title}
          </p>
        </header>

        <section aria-labelledby="outcomes-h" className="rounded-2xl bg-surface p-lv8 shadow-card">
          <h2 id="outcomes-h" className="mb-lv6 text-lg font-bold">
            What you will learn
          </h2>
          <ul className="grid gap-lv3 sm:grid-cols-2">
            {course.outcomes.map((o) => (
              <li key={o} className="flex gap-lv3 text-sm">
                <Icon name="check" size={15} className="mt-0.5 text-accent-text" />
                {o}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="curriculum-h">
          <h2 id="curriculum-h" className="mb-lv6 text-lg font-bold">
            Curriculum
          </h2>
          <div className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-card">
            {course.sections.map((s, i) => (
              <details key={s.title} open={i === 0} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between px-lv7 py-lv6 text-sm font-bold marker:hidden hover:bg-tint [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-lv2">
                    <Icon name="down" size={14} className="transition-transform group-open:rotate-0 -rotate-90" />
                    {s.title}
                  </span>
                  <span className="text-xs font-normal text-ink-faint">{s.lessons.length} lessons</span>
                </summary>
                <ul className="border-t border-line bg-tint">
                  {s.lessons.map((l) => (
                    <li key={l.id} className="flex items-center gap-lv5 px-lv7 py-lv4 text-sm">
                      <Icon name={LESSON_ICON[l.type]} size={14} className="text-ink-sub" />
                      <span className="flex-1">{l.title}</span>
                      <span className="text-xs text-ink-sub">
                        {LESSON_LABEL[l.type]} · {l.minutes} min
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-2xl bg-surface shadow-raised">
          <Cover tone={course.tone} className="aspect-[16/9] border-b border-line" />
          <EnrollPanel slug={course.slug} firstLessonId={lessons[0].id} />
        </div>
      </aside>
    </div>
  );
}
