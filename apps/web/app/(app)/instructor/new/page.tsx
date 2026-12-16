"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Field } from "@/components/ui";
import { CATEGORIES } from "@/lib/mock";

type Draft = { id: number; title: string; lessons: { id: number; title: string; type: string }[] };
let uid = 1;
const newSection = (): Draft => ({ id: uid++, title: "", lessons: [] });

export default function NewCoursePage() {
  const [sections, setSections] = useState<Draft[]>([newSection()]);
  const [saved, setSaved] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiDone, setAiDone] = useState(false);

  const update = (id: number, fn: (s: Draft) => Draft) => setSections((all) => all.map((s) => (s.id === id ? fn(s) : s)));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSaved(true);
      }}
      className="flex max-w-2xl flex-col gap-lv8"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Create course</h1>
        <p className="mt-lv2 text-sm text-ink-sub">Outline your course. You can add video and content after saving.</p>
      </div>

      <section className="flex flex-col gap-lv7 rounded-2xl bg-surface p-lv8 shadow-card">
        <h2 className="text-lg font-bold">Details</h2>
        <Field label="Title" name="title" required maxLength={100} />
        <div className="flex flex-col gap-lv1">
          <label htmlFor="desc" className="text-sm font-bold text-ink-sub">
            Description
          </label>
          <textarea id="desc" name="desc" rows={3} className="field-input" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-lv1">
            <label htmlFor="cat" className="text-sm font-bold text-ink-sub">
              Category
            </label>
            <select id="cat" name="category" className="field-input">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-lv1">
            <label htmlFor="lvl" className="text-sm font-bold text-ink-sub">
              Level
            </label>
            <select id="lvl" name="level" className="field-input">
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-lv7 rounded-2xl bg-surface p-lv8 shadow-card">
        <h2 className="text-lg font-bold">Curriculum</h2>
        {sections.map((s, si) => (
          <div key={s.id} className="flex flex-col gap-lv3 rounded-xl border border-line p-lv6">
            <div className="flex items-end gap-lv2">
              <div className="flex-1">
                <Field
                  label={`Section ${si + 1}`}
                  value={s.title}
                  onChange={(e) => update(s.id, (x) => ({ ...x, title: e.target.value }))}
                  placeholder="e.g. Getting started"
                />
              </div>
              {sections.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove section ${si + 1}`}
                  onClick={() => setSections((all) => all.filter((x) => x.id !== s.id))}
                  className="grid size-9 place-items-center rounded-full text-ink-sub hover:bg-danger-soft hover:text-danger"
                >
                  <Icon name="trash" size={15} />
                </button>
              )}
            </div>
            <ul className="flex flex-col gap-lv3">
              {s.lessons.map((l) => (
                <li key={l.id} className="flex items-center gap-lv2">
                  <label className="sr-only" htmlFor={`l${l.id}`}>
                    Lesson title
                  </label>
                  <input
                    id={`l${l.id}`}
                    value={l.title}
                    onChange={(e) =>
                      update(s.id, (x) => ({ ...x, lessons: x.lessons.map((y) => (y.id === l.id ? { ...y, title: e.target.value } : y)) }))
                    }
                    placeholder="Lesson title"
                    className="field-input flex-1"
                  />
                  <label className="sr-only" htmlFor={`t${l.id}`}>
                    Lesson type
                  </label>
                  <select
                    id={`t${l.id}`}
                    value={l.type}
                    onChange={(e) =>
                      update(s.id, (x) => ({ ...x, lessons: x.lessons.map((y) => (y.id === l.id ? { ...y, type: e.target.value } : y)) }))
                    }
                    className="field-input !w-auto"
                  >
                    <option value="video">Video</option>
                    <option value="reading">Reading</option>
                    <option value="quiz">Quiz</option>
                    <option value="assignment">Assignment</option>
                  </select>
                  <button
                    type="button"
                    aria-label="Remove lesson"
                    onClick={() => update(s.id, (x) => ({ ...x, lessons: x.lessons.filter((y) => y.id !== l.id) }))}
                    className="grid size-8 place-items-center rounded-full text-ink-sub hover:bg-danger-soft hover:text-danger"
                  >
                    <Icon name="x" size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => update(s.id, (x) => ({ ...x, lessons: [...x.lessons, { id: uid++, title: "", type: "video" }] }))}
              className="inline-flex w-fit items-center gap-1 text-sm font-bold text-accent-text hover:underline"
            >
              <Icon name="plus" size={13} /> Add lesson
            </button>
          </div>
        ))}
        <Button type="button" variant="outlined" className="w-fit" onClick={() => setSections((all) => [...all, newSection()])}>
          Add section
        </Button>
      </section>

      <section className="flex items-center justify-between gap-lv4 rounded-2xl bg-surface p-lv8 shadow-card">
        <div>
          <h2 className="flex items-center gap-lv3 text-lg font-bold">
            <Icon name="sparkle" size={15} className="text-accent-text" />
            Generate a quiz with AI
          </h2>
          <p className="mt-lv2 text-sm text-ink-sub">Draft questions from your lesson content. You review before publishing.</p>
          {aiDone && (
            <p role="status" className="mt-lv2 text-xs text-accent-text">
              Sample only. Questions will be generated once the AI service is connected.
            </p>
          )}
        </div>
        <Button
          type="button"
          variant="outlined"
          disabled={aiBusy}
          onClick={() => {
            setAiBusy(true);
            setTimeout(() => {
              setAiBusy(false);
              setAiDone(true);
            }, 900);
          }}
        >
          {aiBusy ? "Generating…" : "Generate"}
        </Button>
      </section>

      <div className="flex items-center gap-lv4">
        <Button type="submit">Save draft</Button>
        {saved && (
          <p role="status" className="text-xs text-accent-text">
            Demo only. Nothing is stored until the courses API is connected.
          </p>
        )}
      </div>
    </form>
  );
}
