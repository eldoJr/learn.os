import Link from "next/link";
import { buttonClass } from "@/components/button-class";
import { Cover, CourseCard, ProgressBar, Rating } from "@/components/course-ui";
import { Icon, type IconName } from "@/components/icons";
import { Logo } from "@/components/ui";
import { COURSES } from "@/lib/mock";

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: "video", title: "Video lessons", text: "Upload once, stream anywhere. Progress is tracked per lesson so learners resume where they stopped." },
  { icon: "quiz", title: "Quizzes", text: "Scored in the browser with instant feedback and a pass mark you control." },
  { icon: "file", title: "Assignments", text: "Learners submit work, instructors review it, and the lesson completes on approval." },
  { icon: "award", title: "Certificates", text: "Issued automatically when the last lesson is done. Printable, with a verifiable ID." },
  { icon: "sparkle", title: "AI assistance", text: "Draft quizzes from your lessons, summarize long content and recommend what to learn next." },
  { icon: "chart", title: "Progress insights", text: "See who is enrolled, who is stuck and which lessons lose people." },
];

const STEPS = [
  ["Build", "Outline sections, add lessons, attach video, write a quiz."],
  ["Publish", "Open enrollment with one click. Learners find it in the catalog."],
  ["Teach", "Review assignments and watch completion rise."],
];

const FACTS = [
  ["4", "Lesson types"],
  ["70%", "Default quiz pass mark"],
  ["1 click", "To enroll"],
  ["Auto", "Certificates on completion"],
];

function Preview() {
  const c = COURSES[0];
  return (
    <div className="rounded-2xl bg-surface p-lv4 text-ink shadow-pop" aria-hidden>
      <div className="grid overflow-hidden rounded-xl bg-canvas sm:grid-cols-[9.5rem_1fr]">
        <div className="hidden flex-col gap-lv2 bg-surface p-lv5 sm:flex">
          <Logo />
          <div className="mt-lv5 flex flex-col gap-lv1 text-xs font-bold">
            <span className="rounded-lg bg-accent-soft px-lv4 py-lv3 text-accent-text">Dashboard</span>
            <span className="px-lv4 py-lv3 text-ink-sub">Browse courses</span>
            <span className="px-lv4 py-lv3 text-ink-sub">Certificates</span>
          </div>
        </div>
        <div className="flex flex-col gap-lv5 p-lv6">
          <div className="overflow-hidden rounded-xl bg-surface shadow-card">
            <Cover tone={c.tone} className="aspect-[16/6]" />
            <div className="p-lv5">
              <p className="text-xs font-bold text-accent-text">Continue learning</p>
              <p className="text-base font-bold">{c.title}</p>
              <div className="mt-lv3">
                <ProgressBar pct={44} />
              </div>
              <div className="mt-lv3 flex items-center justify-between">
                <p className="text-xs text-ink-sub">4 of 9 lessons</p>
                <Rating value={c.rating} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-lv4 text-center">
            {[["2", "Courses"], ["9", "Lessons"], ["1", "Certificate"]].map(([n, l]) => (
              <div key={l} className="rounded-xl bg-surface py-lv4 shadow-card">
                <p className="text-lg font-bold leading-none">{n}</p>
                <p className="mt-lv2 text-xs text-ink-sub">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-lv8">
          <Logo />
          <nav aria-label="Primary" className="hidden items-center gap-lv10 text-sm font-bold text-ink-sub sm:flex">
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#courses" className="hover:text-ink">Courses</a>
            <a href="#teach" className="hover:text-ink">Teach</a>
          </nav>
          <div className="flex items-center gap-lv4">
            <Link href="/login" className={buttonClass("neutral", "small")}>
              Sign in
            </Link>
            <Link href="/register" className={buttonClass("contained", "small")}>
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-brand text-[var(--color-text-high-emphasis-on-green)]">
          <div className="mx-auto grid max-w-6xl items-center gap-lv14 px-lv8 py-lv14 md:py-lv17 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <h1 className="max-w-lg text-4xl font-bold leading-tight tracking-tight md:text-5xl">Teach what you know. Learn what you need.</h1>
              <p className="mt-lv7 max-w-md text-base text-white/90">
                LearnOS gives instructors the tools to build real courses, and gives students a clear path from first lesson to certificate.
              </p>
              <div className="mt-lv10 flex flex-wrap gap-lv5">
                <Link href="/register" className={buttonClass("contained", "large", "!bg-white !text-accent-text hover:!bg-accent-soft")}>
                  Create a free account
                </Link>
                <a href="#courses" className={buttonClass("contained", "large", "border border-white !bg-transparent hover:!bg-white/15")}>
                  Explore courses
                </a>
              </div>
            </div>
            <Preview />
          </div>
        </section>

        <section aria-label="At a glance" className="mx-auto max-w-6xl px-lv8 py-lv10">
          <dl className="grid grid-cols-2 gap-lv6 md:grid-cols-4">
            {FACTS.map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-surface p-lv7 text-center shadow-card">
                <dd className="text-2xl font-bold text-accent-text">{v}</dd>
                <dt className="mt-lv2 text-sm text-ink-sub">{l}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-lv8 py-lv14">
          <h2 className="max-w-md text-3xl font-bold tracking-tight">Everything a course needs, nothing it does not</h2>
          <div className="mt-lv10 grid gap-lv8 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl bg-surface p-lv8 shadow-card">
                <span className="grid size-10 place-items-center rounded-full bg-accent-soft text-accent-text">
                  <Icon name={f.icon} size={18} />
                </span>
                <h3 className="mt-lv6 text-lg font-bold">{f.title}</h3>
                <p className="mt-lv3 text-sm text-ink-sub">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="courses" className="scroll-mt-20 bg-surface">
          <div className="mx-auto max-w-6xl px-lv8 py-lv14">
            <div className="flex items-end justify-between gap-lv6">
              <h2 className="text-3xl font-bold tracking-tight">Popular right now</h2>
              <Link href="/register" className="text-sm font-bold text-accent-text hover:underline">
                See all courses
              </Link>
            </div>
            {/* Scroll-snap carousel, after Spindle HeroCarousel. Keyboard scrollable. */}
            <div
              role="region"
              aria-label="Popular courses"
              tabIndex={0}
              className="-mx-lv8 mt-lv10 flex snap-x snap-mandatory gap-lv8 overflow-x-auto px-lv8 pb-lv8 pt-lv2 [scrollbar-width:thin]"
            >
              {COURSES.map((c) => (
                <div key={c.slug} className="w-[80%] shrink-0 snap-start sm:w-[22rem]">
                  <CourseCard course={c} />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="teach" className="mx-auto max-w-6xl scroll-mt-20 px-lv8 py-lv14">
          <div className="grid gap-lv12 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Publish your first course this week</h2>
              <p className="mt-lv6 max-w-sm text-base text-ink-sub">
                Start with an outline. Add lessons as you record them. Let AI draft the quiz and you edit it.
              </p>
              <Link href="/register" className={buttonClass("contained", "large", "mt-lv10")}>
                Start teaching
              </Link>
            </div>
            <ol className="flex flex-col gap-lv6">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="flex gap-lv7 rounded-2xl bg-surface p-lv8 shadow-card">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-white">{i + 1}</span>
                  <div>
                    <p className="text-lg font-bold">{t}</p>
                    <p className="mt-lv1 text-sm text-ink-sub">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-lv8 pb-lv14">
          <div className="flex flex-col items-start justify-between gap-lv8 rounded-2xl bg-brand p-lv10 text-white sm:flex-row sm:items-center md:p-lv12">
            <div>
              <h2 className="text-2xl font-bold">Ready to start?</h2>
              <p className="mt-lv2 text-base text-white/90">Create an account in under a minute.</p>
            </div>
            <Link href="/register" className={buttonClass("contained", "large", "!bg-white !text-accent-text hover:!bg-accent-soft")}>
              Create a free account
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-lv4 px-lv8 py-lv8 text-sm text-ink-sub sm:flex-row sm:items-center">
          <Logo />
          <p>© 2026 LearnOS. Design tokens from Spindle by CyberAgent (MIT).</p>
        </div>
      </footer>
    </>
  );
}
