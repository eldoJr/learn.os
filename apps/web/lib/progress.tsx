"use client";

import { useSyncExternalStore } from "react";
import { allLessons, COURSES, getCourse, isoDay, seedActivity, SEED_PROGRESS } from "./mock";

/** Client-side stand-in for enrollment and progress endpoints. Persists to localStorage. */
type State = {
  enrolled: string[];
  done: string[];
  completedAt: Record<string, string>;
  /** Minutes studied per local day, "YYYY-MM-DD". */
  activity: Record<string, number>;
  /** Weekly study goal in hours. */
  goal: number;
};

const KEY = "learnos.demo.progress.v2";
const listeners = new Set<() => void>();
let state: State | null = null;
const SERVER: State = { enrolled: [], done: [], completedAt: {}, activity: {}, goal: 4 };
const fresh = (): State => ({ ...structuredClone(SEED_PROGRESS), activity: seedActivity(), goal: 4 });

function load(): State {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? (JSON.parse(raw) as State) : fresh();
  } catch {
    state = fresh();
  }
  return state;
}

function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

export function useProgress() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    load,
    () => SERVER,
  );
}

export const setGoal = (hours: number) => commit({ ...load(), goal: hours });

export const enroll = (slug: string) => {
  const s = load();
  if (!s.enrolled.includes(slug)) commit({ ...s, enrolled: [...s.enrolled, slug] });
};

export function completeLesson(slug: string, lessonId: string) {
  const s = load();
  if (s.done.includes(lessonId)) return;
  const done = [...s.done, lessonId];
  const course = getCourse(slug);
  const finished = course && allLessons(course).every((l) => done.includes(l.id));
  const minutes = course ? (allLessons(course).find((l) => l.id === lessonId)?.minutes ?? 0) : 0;
  const today = isoDay(new Date());
  commit({
    ...s,
    done,
    activity: { ...s.activity, [today]: (s.activity[today] ?? 0) + minutes },
    completedAt: finished ? { ...s.completedAt, [slug]: new Date().toISOString().slice(0, 10) } : s.completedAt,
  });
}

export function courseProgress(s: State, slug: string) {
  const course = getCourse(slug);
  if (!course) return { done: 0, total: 0, pct: 0 };
  const lessons = allLessons(course);
  const done = lessons.filter((l) => s.done.includes(l.id)).length;
  return { done, total: lessons.length, pct: Math.round((done / lessons.length) * 100) };
}

export const nextLesson = (s: State, slug: string) => {
  const course = getCourse(slug);
  return course ? allLessons(course).find((l) => !s.done.includes(l.id)) : undefined;
};

export const enrolledCourses = (s: State) => COURSES.filter((c) => s.enrolled.includes(c.slug));
