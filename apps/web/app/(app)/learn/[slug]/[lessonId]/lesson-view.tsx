"use client";

import Link from "next/link";
import { useState } from "react";
import { LESSON_ICON, LESSON_LABEL, ProgressBar } from "@/components/course-ui";
import { buttonClass } from "@/components/button-class";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui";
import { allLessons, questionsFor, type Course, type Lesson } from "@/lib/mock";
import { completeLesson, courseProgress, enroll, useProgress } from "@/lib/progress";

const PASS = 0.7;

function VideoPlayer({ lesson }: { lesson: Lesson }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-[var(--color-brand-ameba-black)]">
      <div aria-hidden className="absolute inset-0 bg-[var(--primary-green-100)]" />
      <div className="absolute inset-0 grid place-items-center">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause" : "Play"}
          className="grid size-16 place-items-center rounded-full bg-white text-accent-text transition-transform duration-300 hover:scale-105"
        >
          <Icon name={playing ? "x" : "play"} size={20} />
        </button>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-lv4 bg-[var(--color-overlay-medium)] px-lv7 py-lv4 text-xs font-bold text-white">
        <span>{playing ? "Playing" : "Paused"}</span>
        <div className="h-1 flex-1 rounded-full bg-white/25">
          <div className="h-full w-1/5 rounded-full bg-white" />
        </div>
        <span>{lesson.minutes}:00</span>
      </div>
      <p className="absolute left-3 top-3 rounded-full bg-[var(--color-overlay-medium)] px-lv4 py-px text-xs text-white">Preview player. Video upload arrives with the media API.</p>
    </div>
  );
}

function Quiz({ onPass, done }: { onPass: () => void; done: boolean }) {
  const qs = questionsFor();
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [result, setResult] = useState<number | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const score = qs.filter((q, i) => picked[i] === q.answer).length / qs.length;
    setResult(score);
    if (score >= PASS) onPass();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 rounded-2xl bg-surface p-lv8 shadow-card">
      {qs.map((q, i) => (
        <fieldset key={q.q} className="flex flex-col gap-lv2" disabled={result !== null}>
          <legend className="mb-lv3 text-base font-bold">
            {i + 1}. {q.q}
          </legend>
          {q.options.map((o, j) => {
            const reveal = result !== null;
            const right = reveal && j === q.answer;
            const wrong = reveal && picked[i] === j && j !== q.answer;
            return (
              <label
                key={o}
                className={`flex min-h-10 cursor-pointer items-center gap-lv4 rounded-lg border px-lv5 py-lv3 text-sm ${
                  right ? "border-accent bg-accent-soft" : wrong ? "border-danger bg-danger-soft" : "border-line-mid hover:bg-tint"
                }`}
              >
                <input type="radio" name={`q${i}`} required checked={picked[i] === j} onChange={() => setPicked({ ...picked, [i]: j })} className="accent-accent" />
                {o}
                {right && <span className="ml-auto text-xs text-accent-text">Correct</span>}
                {wrong && <span className="ml-auto text-xs text-danger">Incorrect</span>}
              </label>
            );
          })}
        </fieldset>
      ))}
      {result === null ? (
        <Button type="submit" className="w-fit">
          Submit answers
        </Button>
      ) : (
        <div role="status" className="flex items-center justify-between rounded-xl bg-tint p-lv6 text-sm">
          <span>
            Score <strong>{Math.round(result * 100)}%</strong>. {result >= PASS ? "You passed." : "You need 70% to pass."}
          </span>
          {result < PASS && (
            <Button
              type="button"
              variant="outlined"
              onClick={() => {
                setResult(null);
                setPicked({});
              }}
            >
              Try again
            </Button>
          )}
        </div>
      )}
      {done && result === null && <p className="text-xs text-accent-text">You already passed this quiz.</p>}
    </form>
  );
}

function Assignment({ onSubmit, done }: { onSubmit: () => void; done: boolean }) {
  const [sent, setSent] = useState(done);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
        onSubmit();
      }}
      className="flex flex-col gap-lv4 rounded-2xl bg-surface p-lv8 shadow-card"
    >
      <div>
        <h2 className="text-lg font-bold">Your submission</h2>
        <p className="mt-lv1 text-xs text-ink-sub">Describe your approach and paste a link to your work. Your instructor reviews it.</p>
      </div>
      <label htmlFor="sub" className="sr-only">
        Submission
      </label>
      <textarea
        id="sub"
        required
        disabled={sent}
        rows={6}
        placeholder="What did you build, and what would you change next?"
        className="field-input disabled:bg-tint"
      />
      {sent ? (
        <p role="status" className="text-xs text-accent-text">
          Submitted. Awaiting instructor review.
        </p>
      ) : (
        <Button type="submit" className="w-fit">
          Submit assignment
        </Button>
      )}
    </form>
  );
}

function Reading({ lesson }: { lesson: Lesson }) {
  return (
    <article className="flex flex-col gap-lv4 rounded-2xl border border-line bg-surface p-5 text-[0.8125rem] leading-relaxed shadow-card">
      <h2 className="text-lg font-bold">{lesson.title}</h2>
      <p>Good practice starts with a clear mental model. Before reaching for a tool, describe the problem in one sentence and list what you already know.</p>
      <p>Work in small steps and check each one. When something surprises you, trace it back to an assumption rather than patching the symptom.</p>
      <p className="rounded-xl bg-tint p-lv6 text-ink-sub">Reading content from the lesson editor will render here.</p>
    </article>
  );
}

export function LessonView({ course, lessonId }: { course: Course; lessonId: string }) {
  const p = useProgress();
  const lessons = allLessons(course);
  const idx = lessons.findIndex((l) => l.id === lessonId);
  const lesson = lessons[idx];
  const prev = lessons[idx - 1];
  const next = lessons[idx + 1];
  const done = p.done.includes(lesson.id);
  const { pct, done: n, total } = courseProgress(p, course.slug);
  const [aiOpen, setAiOpen] = useState(false);

  const mark = () => {
    enroll(course.slug);
    completeLesson(course.slug, lesson.id);
  };

  return (
    <div className="-mx-lv6 -my-lv8 md:-mx-lv10 md:-my-lv10 grid min-h-[calc(100vh-3.5rem)] lg:grid-cols-[1fr_19rem]">
      <div className="flex min-w-0 flex-col gap-lv8 p-lv6 pb-28 md:p-lv10 lg:pb-lv10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-lv2 text-xs text-ink-sub">
          <Link href={`/courses/${course.slug}`} className="inline-flex items-center gap-1 hover:text-ink">
            <Icon name="left" size={13} />
            {course.title}
          </Link>
        </nav>
        <div>
          <p className="text-xs font-bold text-accent-text">{LESSON_LABEL[lesson.type]}</p>
          <h1 className="mt-lv2 text-2xl font-bold tracking-tight">{lesson.title}</h1>
        </div>

        {lesson.type === "video" && <VideoPlayer lesson={lesson} />}
        {lesson.type === "reading" && <Reading lesson={lesson} />}
        {lesson.type === "quiz" && <Quiz onPass={mark} done={done} />}
        {lesson.type === "assignment" && <Assignment onSubmit={mark} done={done} />}

        <section className="rounded-2xl bg-surface shadow-card">
          <button
            type="button"
            aria-expanded={aiOpen}
            aria-controls="ai-summary"
            onClick={() => setAiOpen((o) => !o)}
            className="flex w-full min-h-12 items-center justify-between px-lv7 py-lv4 text-sm font-bold"
          >
            <span className="flex items-center gap-lv2">
              <Icon name="sparkle" size={15} className="text-accent-text" />
              AI summary
            </span>
            <Icon name="down" size={14} className={aiOpen ? "" : "-rotate-90"} />
          </button>
          {aiOpen && (
            <div id="ai-summary" className="border-t border-line px-lv7 py-lv6 text-sm text-ink-sub">
              <p>Sample summary. Once the AI service is connected, key points for this lesson are generated here.</p>
            </div>
          )}
        </section>

        {/* Spindle BottomButton pattern: fixed action bar on small screens, inline from lg. */}
        <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-lv4 border-t border-line bg-surface px-lv6 py-lv5 shadow-pop md:left-60 lg:static lg:border-t lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-lv6 lg:shadow-none">
          {prev ? (
            <Link href={`/learn/${course.slug}/${prev.id}`} className={buttonClass("neutral")}>
              Previous
            </Link>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-lv4">
            {(lesson.type === "video" || lesson.type === "reading") &&
              (done ? (
                <span className="inline-flex items-center gap-1 text-sm font-bold text-accent-text">
                  <Icon name="check" size={15} /> Completed
                </span>
              ) : (
                <Button type="button" variant="outlined" onClick={mark}>
                  Mark complete
                </Button>
              ))}
            {next ? (
              <Link href={`/learn/${course.slug}/${next.id}`} className={buttonClass("contained")}>
                Next lesson
              </Link>
            ) : (
              pct === 100 && (
                <Link href={`/certificates/${course.slug}`} className={buttonClass("contained")}>
                  Get certificate
                </Link>
              )
            )}
          </div>
        </div>
      </div>

      <aside aria-label="Course content" className="border-t border-line bg-surface lg:border-l lg:border-t-0">
        <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto">
          <div className="border-b border-line p-lv7">
            <p className="text-sm font-bold">{course.title}</p>
            <div className="mt-lv2">
              <ProgressBar pct={pct} label="Course progress" />
            </div>
            <p className="mt-lv2 text-xs text-ink-sub">
              {n} of {total} complete
            </p>
          </div>
          {course.sections.map((s) => (
            <div key={s.title}>
              <p className="bg-tint px-lv7 py-lv3 text-xs font-bold text-ink-sub">{s.title}</p>
              <ul>
                {s.lessons.map((l) => {
                  const isDone = p.done.includes(l.id);
                  const current = l.id === lesson.id;
                  return (
                    <li key={l.id}>
                      <Link
                        href={`/learn/${course.slug}/${l.id}`}
                        aria-current={current ? "page" : undefined}
                        className={`flex min-h-11 items-center gap-lv4 px-lv7 py-lv3 text-sm ${current ? "bg-accent-soft font-bold text-accent-text" : "hover:bg-tint"}`}
                      >
                        <span
                          className={`grid size-4 shrink-0 place-items-center rounded-full border ${isDone ? "border-accent bg-accent text-white" : "border-line-mid"}`}
                        >
                          {isDone && <Icon name="check" size={10} />}
                        </span>
                        <span className="flex-1">{l.title}</span>
                        <Icon name={LESSON_ICON[l.type]} size={13} className="text-ink-sub" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
