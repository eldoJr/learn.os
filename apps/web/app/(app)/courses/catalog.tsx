"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CourseCard } from "@/components/course-ui";
import { CATEGORIES, COURSES, type Level } from "@/lib/mock";

const LEVELS: Level[] = ["Beginner", "Intermediate", "Advanced"];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-8 rounded-full px-lv5 text-[0.8125rem] font-bold transition-colors duration-300 ${
        active ? "bg-accent text-white" : "bg-tint-2 text-ink-sub hover:bg-[var(--color-hover-neutral-button)]"
      }`}
    >
      {children}
    </button>
  );
}

export function Catalog() {
  const initial = useSearchParams().get("q") ?? "";
  const [q, setQ] = useState(initial);
  const [cat, setCat] = useState<string | null>(null);
  const [level, setLevel] = useState<Level | null>(null);

  const term = q.trim().toLowerCase();
  const results = COURSES.filter(
    (c) =>
      (!cat || c.category === cat) &&
      (!level || c.level === level) &&
      (!term || `${c.title} ${c.subtitle} ${c.category} ${c.instructor.name}`.toLowerCase().includes(term)),
  );

  return (
    <div className="flex flex-col gap-lv8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Browse courses</h1>
        <p className="mt-lv2 text-sm text-ink-sub">Learn from practitioners. Finish a course to earn a certificate.</p>
      </div>

      <div className="flex flex-col gap-lv6">
        <div>
          <label htmlFor="catalog-q" className="sr-only">
            Filter courses
          </label>
          <input
            id="catalog-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title, topic or instructor"
            className="field-input max-w-md"
          />
        </div>
        <div className="flex flex-wrap items-center gap-lv2" role="group" aria-label="Filters">
          <Chip active={!cat} onClick={() => setCat(null)}>
            All topics
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c} active={cat === c} onClick={() => setCat(cat === c ? null : c)}>
              {c}
            </Chip>
          ))}
          <span aria-hidden className="mx-lv2 h-4 w-px bg-line" />
          {LEVELS.map((l) => (
            <Chip key={l} active={level === l} onClick={() => setLevel(level === l ? null : l)}>
              {l}
            </Chip>
          ))}
        </div>
      </div>

      <p className="text-sm text-ink-sub" role="status">
        {results.length} {results.length === 1 ? "course" : "courses"}
      </p>
      {results.length ? (
        <div className="grid gap-lv8 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((c) => (
            <CourseCard key={c.slug} course={c} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-surface p-lv11 text-center text-sm text-ink-sub shadow-card">
          No courses match your filters.
        </div>
      )}
    </div>
  );
}
