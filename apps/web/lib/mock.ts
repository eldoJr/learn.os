/**
 * MOCK DATA. The API only exposes auth so far. Everything here is a stand-in for the
 * courses, lessons and quiz endpoints and should be replaced by api() calls once they ship.
 */

export type LessonType = "video" | "reading" | "quiz" | "assignment";
export type Lesson = { id: string; title: string; type: LessonType; minutes: number };
export type Section = { title: string; lessons: Lesson[] };
export type Level = "Beginner" | "Intermediate" | "Advanced";
export type Course = {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  level: Level;
  instructor: { name: string; title: string };
  rating: number;
  students: number;
  tone: number;
  outcomes: string[];
  sections: Section[];
};
export type Question = { q: string; options: string[]; answer: number };

export const CATEGORIES = ["Development", "Data", "Design", "Business"] as const;

const L = (id: string, title: string, type: LessonType, minutes: number): Lesson => ({ id, title, type, minutes });

export const COURSES: Course[] = [
  {
    slug: "react-foundations",
    title: "React Foundations",
    subtitle: "Build interfaces from components, state and effects, then ship a small app.",
    category: "Development",
    level: "Beginner",
    instructor: { name: "Mina Okafor", title: "Staff Engineer" },
    rating: 4.8,
    students: 3420,
    tone: 0,
    outcomes: ["Model UI as components and state", "Fetch and cache server data", "Write tests that survive refactors", "Deploy a production build"],
    sections: [
      { title: "Getting started", lessons: [L("rf-1", "How React thinks", "video", 9), L("rf-2", "Your first component", "video", 12), L("rf-3", "JSX in practice", "reading", 6)] },
      { title: "State and events", lessons: [L("rf-4", "useState and re-rendering", "video", 14), L("rf-5", "Lifting state up", "video", 11), L("rf-6", "Check your understanding", "quiz", 8)] },
      { title: "Effects and data", lessons: [L("rf-7", "Effects without footguns", "video", 16), L("rf-8", "Fetching data", "video", 13), L("rf-9", "Build a task tracker", "assignment", 45)] },
    ],
  },
  {
    slug: "data-literacy",
    title: "Data Literacy for Teams",
    subtitle: "Read charts critically, ask better questions, and make decisions with numbers.",
    category: "Data",
    level: "Beginner",
    instructor: { name: "Daniel Reyes", title: "Data Lead" },
    rating: 4.7,
    students: 5120,
    tone: 1,
    outcomes: ["Spot misleading charts", "Frame questions as hypotheses", "Summarize a dataset in minutes"],
    sections: [
      { title: "Thinking in data", lessons: [L("dl-1", "What a number can and cannot say", "video", 10), L("dl-2", "Averages and spread", "reading", 7), L("dl-3", "Quick check", "quiz", 6)] },
      { title: "Communicating results", lessons: [L("dl-4", "Choosing the right chart", "video", 12), L("dl-5", "Write the one-page brief", "assignment", 30)] },
    ],
  },
  {
    slug: "product-design-systems",
    title: "Design Systems in Practice",
    subtitle: "Tokens, components and governance that keep a product consistent as it grows.",
    category: "Design",
    level: "Intermediate",
    instructor: { name: "Aiko Tanaka", title: "Design Systems Lead" },
    rating: 4.9,
    students: 1870,
    tone: 2,
    outcomes: ["Define a token architecture", "Document components for engineers", "Run a contribution model"],
    sections: [
      { title: "Foundations", lessons: [L("ds-1", "Why systems exist", "video", 8), L("ds-2", "Color and spacing tokens", "video", 15), L("ds-3", "Token naming", "reading", 9)] },
      { title: "Components", lessons: [L("ds-4", "Anatomy of a button", "video", 13), L("ds-5", "Documenting states", "video", 10), L("ds-6", "Tokens quiz", "quiz", 7), L("ds-7", "Audit a UI", "assignment", 40)] },
    ],
  },
  {
    slug: "sql-for-analysts",
    title: "SQL for Analysts",
    subtitle: "From SELECT to window functions, with real datasets and honest query plans.",
    category: "Data",
    level: "Intermediate",
    instructor: { name: "Daniel Reyes", title: "Data Lead" },
    rating: 4.8,
    students: 4310,
    tone: 3,
    outcomes: ["Join and aggregate with confidence", "Use window functions", "Read a query plan"],
    sections: [
      { title: "Core queries", lessons: [L("sq-1", "SELECT and filtering", "video", 11), L("sq-2", "Joins explained", "video", 17), L("sq-3", "Aggregation", "video", 12)] },
      { title: "Beyond the basics", lessons: [L("sq-4", "Window functions", "video", 18), L("sq-5", "Reading EXPLAIN", "reading", 10), L("sq-6", "SQL quiz", "quiz", 10)] },
    ],
  },
  {
    slug: "startup-finance",
    title: "Finance for Founders",
    subtitle: "Unit economics, runway and fundraising basics without the jargon.",
    category: "Business",
    level: "Beginner",
    instructor: { name: "Priya Nair", title: "Former CFO" },
    rating: 4.6,
    students: 2290,
    tone: 4,
    outcomes: ["Build a simple financial model", "Compute runway and burn", "Prepare for investor questions"],
    sections: [
      { title: "The numbers that matter", lessons: [L("sf-1", "Revenue vs. cash", "video", 9), L("sf-2", "Unit economics", "video", 14), L("sf-3", "Runway quiz", "quiz", 6)] },
      { title: "Raising money", lessons: [L("sf-4", "How rounds work", "video", 12), L("sf-5", "Model your next 12 months", "assignment", 50)] },
    ],
  },
  {
    slug: "node-apis",
    title: "Production APIs with Node",
    subtitle: "Design, secure and observe HTTP APIs that survive real traffic.",
    category: "Development",
    level: "Advanced",
    instructor: { name: "Mina Okafor", title: "Staff Engineer" },
    rating: 4.9,
    students: 1540,
    tone: 5,
    outcomes: ["Design resource-oriented APIs", "Implement auth and rate limits", "Add tracing and metrics"],
    sections: [
      { title: "Design", lessons: [L("na-1", "Resource modeling", "video", 15), L("na-2", "Errors and status codes", "reading", 8)] },
      { title: "Hardening", lessons: [L("na-3", "Auth flows and refresh rotation", "video", 20), L("na-4", "Rate limiting", "video", 12), L("na-5", "Security quiz", "quiz", 9), L("na-6", "Harden a sample API", "assignment", 60)] },
    ],
  },
];

export const getCourse = (slug: string) => COURSES.find((c) => c.slug === slug);
export const allLessons = (c: Course) => c.sections.flatMap((s) => s.lessons);
export const courseMinutes = (c: Course) => allLessons(c).reduce((n, l) => n + l.minutes, 0);
export const formatDuration = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min` : ""}`.trim());

const BANK: Question[] = [
  { q: "Which statement best describes the main goal of this module?", options: ["Memorize terminology", "Apply the core idea to a realistic case", "Skip the fundamentals", "Replace testing with review"], answer: 1 },
  { q: "What should you check first when a result looks surprising?", options: ["The assumptions behind it", "The font size", "The release date", "Nothing, trust it"], answer: 0 },
  { q: "Which habit makes your work easier to review?", options: ["Large unrelated changes", "Small, focused steps with notes", "No documentation", "Private naming schemes"], answer: 1 },
  { q: "When two options trade off, what is the best next step?", options: ["Pick randomly", "Pick the newest", "State the criteria and compare", "Avoid the decision"], answer: 2 },
];
export const questionsFor = (): Question[] => BANK;

/** Cover palettes from Spindle "Expressive" primitives: 5 (background), 70 (strong), 20 (soft). */
export const TONES = [
  { bg: "#e0f5f1", a: "#00886b", b: "#81d5c3" }, // Expressive Green
  { bg: "#e3f4fa", a: "#3f82b4", b: "#8dcfec" }, // Expressive Blue
  { bg: "#faf1e2", a: "#d37423", b: "#edc488" }, // Expressive Yellow
  { bg: "#ede8fb", a: "#3533d1", b: "#b2a1f0" }, // Expressive Lavender
  { bg: "#fce4e9", a: "#bb234d", b: "#f28fa6" }, // Expressive Pink
  { bg: "#e7f5e9", a: "#298737", b: "#a1d5a7" }, // Primary Green
];

/** Demo progress used the first time a user opens the app. */
export const SEED_PROGRESS = {
  enrolled: ["react-foundations", "data-literacy"],
  done: ["rf-1", "rf-2", "rf-3", "rf-4", "dl-1", "dl-2", "dl-3", "dl-4", "dl-5"],
  completedAt: { "data-literacy": "2026-08-30" } as Record<string, string>,
};

export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Demo study history (minutes per day) ending yesterday, from a fixed seed. Replaced by real activity data later. */
export function seedActivity(today = new Date()): Record<string, number> {
  let seed = 329;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: Record<string, number> = {};
  for (let i = 200; i >= 1; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    let m = rand() < (weekend ? 0.55 : 0.25) ? 0 : Math.round((weekend ? 15 : 25) + rand() * (weekend ? 40 : 80));
    if (i >= 1 && i <= 5) m = [40, 65, 30, 55, 45][5 - i];
    if (i === 6) m = 0;
    if (m > 0) out[isoDay(d)] = m;
  }
  return out;
}
