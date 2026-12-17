"use client";

/**
 * Study streak, weekly goal and heatmap.
 * Adapted from "Learning Streak Tracker" by Code and Chill (21st.dev/@codeandchill/components/ardeo-streak):
 * same structure and behavior, rebuilt on Spindle tokens, with CSS transitions instead of motion/lucide.
 */
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "./icons";

type Day = { date: string; minutes: number };

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ROW_LABEL = ["Mon", "", "Wed", "", "Fri", "", ""];
const CELL = 14;
const GAP = 3;
const ROW_W = 30;

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s: string) => {
  const [y = 1970, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const label = (s: string) => {
  const t = parse(s);
  return `${DOW[t.getDay()]}, ${t.getDate()} ${MON[t.getMonth()]}`;
};
const hm = (min: number) => (min < 60 ? `${min}m` : `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, "0")}m`);
const level = (m: number) => (m <= 0 ? 0 : m < 30 ? 1 : m < 60 ? 2 : m < 90 ? 3 : 4);

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => e && setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function StudyStreak({
  activity,
  goal,
  onGoalChange,
  action,
  dailyMinimum = 20,
  weeks = 40,
}: {
  activity: Record<string, number>;
  goal: number;
  onGoalChange: (hours: number) => void;
  action?: React.ReactNode;
  dailyMinimum?: number;
  weeks?: number;
}) {
  const uid = useId();
  const [edit, setEdit] = useState(false);
  const [cursor, setCursor] = useState<number | null>(null);
  const editBtn = useRef<HTMLButtonElement>(null);
  const [heatRef, heatW] = useWidth<HTMLDivElement>();

  // Daily series for the last 200 days, ending today.
  const today = new Date();
  const days: Day[] = Array.from({ length: 200 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (199 - i));
    const key = iso(d);
    return { date: key, minutes: activity[key] ?? 0 };
  });

  const hit = (d?: Day) => !!d && d.minutes >= dailyMinimum;
  const todayDay = days[days.length - 1];
  let streak = 0;
  for (let i = days.length - (hit(todayDay) ? 1 : 2); i >= 0 && hit(days[i]); i--) streak++;
  let best = 0;
  let run = 0;
  for (const d of days) {
    run = hit(d) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const week = days.slice(-7);
  const weekMin = week.reduce((a, d) => a + d.minutes, 0);
  const pct = Math.min(1, weekMin / 60 / goal);
  const barMax = Math.max(dailyMinimum * 3, 60, ...week.map((d) => d.minutes));

  // Heatmap: whole weeks, Monday first, ending with this week.
  const fit = heatW ? Math.max(8, Math.floor((heatW - ROW_W + GAP) / (CELL + GAP))) : weeks;
  const weeksShown = Math.min(weeks, fit);
  const lead = (today.getDay() + 6) % 7;
  const cellsN = Math.min(days.length, (weeksShown - 1) * 7 + lead + 1);
  const shown = days.slice(-cellsN);
  const blanks = shown[0] ? (parse(shown[0].date).getDay() + 6) % 7 : 0;
  const cells: (Day | null)[] = [...Array.from({ length: blanks }, () => null), ...shown];
  const cols = Math.ceil(cells.length / 7);
  const safe = cursor !== null && cursor < cells.length ? cursor : null;
  const cur = safe !== null ? cells[safe] : null;
  const totalMin = shown.reduce((a, d) => a + d.minutes, 0);
  const active = shown.filter((d) => d.minutes > 0).length;

  const monthCols: { col: number; text: string }[] = [];
  for (let c = 0; c < cols; c++) {
    const first = cells.slice(c * 7, c * 7 + 7).find((d): d is Day => !!d);
    if (!first) continue;
    const t = parse(first.date);
    const prev = monthCols[monthCols.length - 1];
    if (c === 0 ? t.getDate() <= 21 : t.getDate() <= 7) {
      if (!prev || c - prev.col >= 3) monthCols.push({ col: c, text: MON[t.getMonth()] ?? "" });
    }
  }

  const closeEdit = () => {
    setEdit(false);
    requestAnimationFrame(() => editBtn.current?.focus());
  };
  const heatKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1 };
    if (e.key === "Escape") return setCursor(null);
    const d = moves[e.key];
    if (d === undefined) return;
    e.preventDefault();
    const start = safe ?? cells.length - 1;
    let j = start + d;
    if (j < 0 || j >= cells.length || !cells[j]) j = start;
    setCursor(j);
  };

  const tipCol = safe !== null ? Math.floor(safe / 7) : 0;
  const tipRow = safe !== null ? safe % 7 : 0;
  const tipAlign = tipCol < 3 ? "start" : tipCol > cols - 4 ? "end" : "mid";
  const cellPct = 100 / cols;

  const R = 40;
  const SW = 11;
  const C = 2 * Math.PI * R;

  return (
    <section aria-label="Study streak" className="flex flex-col gap-lv6">
      <div className="grid gap-lv6 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Streak tile */}
        <div className="flex flex-col rounded-2xl bg-accent p-lv8 text-white">
          <div className="flex items-center justify-between gap-lv4">
            <span className="text-sm font-bold text-white/85">Study streak</span>
            <span className="inline-flex min-h-7 items-center gap-lv2 rounded-full bg-white/20 px-lv4 text-xs font-bold">
              <Icon name="trophy" size={13} />
              Best {best} days
            </span>
          </div>
          <div className="mt-lv4 flex flex-wrap items-end justify-between gap-x-lv6 gap-y-lv4">
            <div className="flex items-end gap-lv4">
              <span className="text-6xl font-bold leading-[0.9] tracking-tight tabular-nums">{streak}</span>
              <div className="pb-1">
                <Icon name="flame" size={20} className="fill-white" />
                <span className="mt-1 block text-sm font-bold leading-tight text-white/85">day streak</span>
              </div>
            </div>
            {action}
          </div>

          <div className="mt-auto pt-lv8">
            <div className="flex items-baseline justify-between text-xs font-bold text-white/85">
              <span>This week · {hm(weekMin)}</span>
              <span>{hit(todayDay) ? "Today counted" : `${dailyMinimum} min keeps it going`}</span>
            </div>
            <div className="relative mt-lv3" role="list" aria-label={`This week; a day counts from ${dailyMinimum} minutes`}>
              <div className="grid grid-cols-7 gap-lv3">
                {week.map((d, i) => {
                  const isToday = i === week.length - 1;
                  const met = hit(d);
                  const h = Math.max(8, Math.min(100, (d.minutes / barMax) * 100));
                  return (
                    <div key={d.date} role="listitem" aria-label={`${label(d.date)}: ${d.minutes} minutes${met ? ", counted" : ""}`} className="flex flex-col items-center gap-lv2">
                      <span className={`relative block h-14 w-full overflow-hidden rounded-lg bg-white/15 ${isToday ? "ring-[1.5px] ring-inset ring-white" : ""}`}>
                        <i
                          className={`absolute inset-x-0 bottom-0 block rounded-lg transition-[height] duration-700 ${met ? "bg-white" : "bg-white/40"}`}
                          style={{ height: `${h}%` }}
                        />
                      </span>
                      <small className={`text-xs font-bold leading-4 ${isToday ? "" : "text-white/85"}`}>{isToday ? "Today" : DOW[parse(d.date).getDay()]?.slice(0, 2)}</small>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Weekly goal tile */}
        <div
          className="flex flex-col rounded-2xl bg-[var(--gray-100)] p-lv8 text-white sm:min-h-60"
          onKeyDown={(e) => e.key === "Escape" && edit && closeEdit()}
        >
          <div className="flex items-center justify-between">
            <h2 id={`${uid}-goal`} className="text-sm font-bold text-white/75">
              Weekly goal
            </h2>
            <button
              ref={editBtn}
              type="button"
              aria-label={edit ? "Close the goal editor" : "Change the weekly goal"}
              aria-expanded={edit}
              onClick={() => (edit ? closeEdit() : setEdit(true))}
              className="grid size-10 place-items-center rounded-full ring-1 ring-inset ring-white/25 transition-colors duration-300 hover:bg-white/10"
            >
              <Icon name={edit ? "x" : "pencil"} size={15} />
            </button>
          </div>
          {edit ? (
            <div className="mt-auto">
              <p className="text-sm font-bold text-white/75">Hours a week</p>
              <div className="mt-lv5 flex items-center gap-lv6">
                <button type="button" aria-label="One hour less" disabled={goal <= 1} onClick={() => onGoalChange(goal - 1)} className="grid size-12 place-items-center rounded-full bg-white/15 transition-opacity disabled:opacity-30">
                  <Icon name="minus" size={17} />
                </button>
                <output aria-live="polite" className="min-w-[2ch] text-center text-5xl font-bold leading-none tabular-nums">
                  {goal}
                </output>
                <button type="button" aria-label="One hour more" disabled={goal >= 40} onClick={() => onGoalChange(goal + 1)} className="grid size-12 place-items-center rounded-full bg-white/15 transition-opacity disabled:opacity-30">
                  <Icon name="plus" size={17} />
                </button>
              </div>
              <button type="button" onClick={closeEdit} className="mt-lv7 inline-flex min-h-10 items-center gap-lv2 rounded-full bg-white px-lv7 text-sm font-bold text-ink">
                <Icon name="check" size={15} /> Done
              </button>
            </div>
          ) : (
            <div className="mt-auto flex flex-col">
              <div className="flex items-center gap-lv6">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-5xl font-bold leading-none tabular-nums">{Math.round(pct * 100)}</span>
                    <span className="text-lg font-bold text-white/75">%</span>
                  </div>
                  <small className="mt-lv3 block text-xs font-bold text-white/75">
                    {(weekMin / 60).toFixed(1)} of {goal} hrs, last 7 days
                  </small>
                </div>
                <div className="relative w-24 flex-none" role="meter" aria-labelledby={`${uid}-goal`} aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
                  <svg viewBox="0 0 100 100" className="block h-auto w-full -rotate-90" aria-hidden="true">
                    <circle cx="50" cy="50" r={R} fill="none" strokeWidth={SW} stroke="rgb(255 255 255 / 0.15)" />
                    <circle
                      cx="50"
                      cy="50"
                      r={R}
                      fill="none"
                      strokeWidth={SW}
                      stroke="var(--primary-green-40)"
                      strokeLinecap="round"
                      strokeDasharray={C}
                      strokeDashoffset={C * (1 - pct)}
                      className="transition-[stroke-dashoffset] duration-1000"
                    />
                  </svg>
                  <span className="absolute inset-0 grid place-items-center text-[var(--primary-green-40)]">
                    <Icon name="sparkle" size={22} />
                  </span>
                </div>
              </div>
              <div className="mt-lv7 grid grid-cols-2 gap-lv4 border-t border-white/15 pt-lv6 text-xs font-bold">
                <span className="flex flex-col gap-0.5">
                  <span className="text-white/75">To go</span>
                  <span className="flex items-center gap-lv3 text-sm">
                    <i className="size-2 rounded-full bg-[var(--primary-green-40)]" />
                    {pct >= 1 ? "Goal met" : `${(goal - weekMin / 60).toFixed(1)} hrs`}
                  </span>
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-white/75">Daily pace</span>
                  <span className="text-sm">{hm(Math.ceil(Math.max(0, goal * 60 - weekMin) / 7))} a day</span>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Heatmap */}
      <div className="rounded-2xl bg-surface p-lv7 shadow-card sm:px-lv9 sm:py-lv8">
        <div className="flex flex-wrap items-end justify-between gap-x-lv9 gap-y-lv5">
          <div>
            <h3 className="text-base font-bold">Last {weeksShown} weeks</h3>
            <p className="text-sm text-ink-sub">Every day you studied</p>
          </div>
          <dl className="flex gap-lv8 text-sm">
            {[
              ["Studied", hm(totalMin)],
              ["Active days", String(active)],
              ["Per active day", hm(Math.round(totalMin / Math.max(1, active)))],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col">
                <dt className="text-xs text-ink-sub">{k}</dt>
                <dd className="text-base font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div ref={heatRef} className="mt-lv6">
          <div className="relative h-5 text-xs font-bold text-ink-faint" style={{ marginLeft: ROW_W }} aria-hidden="true">
            {monthCols.map((m) => (
              <span key={`${m.col}-${m.text}`} className="absolute top-0" style={{ left: `${m.col * cellPct}%` }}>
                {m.text}
              </span>
            ))}
          </div>
          <div className="flex">
            <div className="grid flex-none text-xs font-bold text-ink-faint" style={{ width: ROW_W, gridTemplateRows: "repeat(7, minmax(0, 1fr))", rowGap: GAP }} aria-hidden="true">
              {ROW_LABEL.map((r, i) => (
                <span key={i} className="flex items-center leading-none">
                  {r}
                </span>
              ))}
            </div>
            <div className="relative min-w-0 flex-1">
              <div
                className="grid rounded-md"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoFlow: "column", gridTemplateRows: "repeat(7, auto)", gap: GAP }}
                role="group"
                aria-label="Study minutes per day; arrow keys move between days"
                aria-describedby={`${uid}-tip`}
                tabIndex={0}
                onKeyDown={heatKey}
                onFocus={() => safe === null && setCursor(cells.length - 1)}
                onBlur={() => setCursor(null)}
                onPointerLeave={() => setCursor(null)}
              >
                {cells.map((d, i) =>
                  d ? (
                    <i
                      key={d.date}
                      className={`hc l${level(d.minutes)} ${i === cells.length - 1 ? "now" : ""} ${safe === i ? "on" : ""}`}
                      onPointerEnter={() => setCursor(i)}
                    />
                  ) : (
                    <i key={`b${i}`} className="block aspect-square" />
                  ),
                )}
              </div>
              {cur && (
                <div className="pointer-events-none absolute z-10" style={{ left: `${(tipCol + 0.5) * cellPct}%`, top: `${(tipRow / 7) * 100}%` }}>
                  <div
                    className={`absolute bottom-1.5 whitespace-nowrap rounded-xl bg-[var(--gray-100)] px-lv5 py-lv3 text-white shadow-pop ${
                      tipAlign === "start" ? "-left-3" : tipAlign === "end" ? "-right-3" : "left-0 -translate-x-1/2"
                    }`}
                  >
                    <span className="block text-xs text-white/75">{label(cur.date)}</span>
                    <span className="mt-0.5 flex items-center gap-lv2 text-sm font-bold">
                      <i className={`hc l${level(cur.minutes)} w-2.5 !rounded-[3px]`} />
                      {cur.minutes ? hm(cur.minutes) : "Rest day"}
                      {hit(cur) && <Icon name="check" size={13} />}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-lv6 flex flex-wrap items-center justify-between gap-lv4 text-xs font-bold text-ink-faint">
          <p id={`${uid}-tip`} aria-live="polite">
            {cur ? `${label(cur.date)}: ${cur.minutes ? hm(cur.minutes) : "rest day"}` : "Hover a day, or focus and use the arrow keys"}
          </p>
          <div className="flex items-center gap-lv2" aria-hidden="true">
            <span className="mr-1">Less</span>
            {[0, 1, 2, 3, 4].map((l) => (
              <i key={l} className={`hc l${l} w-3.5`} />
            ))}
            <span className="ml-1">More</span>
          </div>
        </div>
      </div>
    </section>
  );
}
