"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import RevealSection from "@/components/landing/RevealSection";
import CosmicBackdrop from "@/components/landing/CosmicBackdrop";
import { Activity, ArrowUpRight, CheckSquare, Flame, Target, Trophy, Zap } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getHabitIcon } from "@/lib/habit-icons";
import { getLocalStreakCount } from "@/lib/utils";
import type { DashboardStats, Goal, Habit, HabitLog, Task } from "@/types";

const HEATMAP_COLORS = ["var(--heat-empty)", "var(--heat-low)", "var(--heat-mid)", "var(--heat-high)"];
const CYAN = "var(--accent)";
const MUTED = "var(--text-muted)";
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHORT_DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const shift = (date: Date, days: number) => { const d = new Date(date); d.setDate(d.getDate() + days); return d; };
const normalize = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase();

function maxStreakDays(logs: HabitLog[]) {
  const byHabit = new Map<string, Set<string>>();
  for (const log of logs) {
    const days = byHabit.get(log.habit_id) ?? new Set<string>();
    days.add(log.completed_date.slice(0, 10));
    byHabit.set(log.habit_id, days);
  }
  let longest = 0;
  for (const days of byHabit.values()) {
    const sorted = [...days].sort();
    let run = 0;
    let prev = "";
    for (const day of sorted) {
      const date = new Date(`${day}T12:00:00`);
      const prior = new Date(date); prior.setDate(prior.getDate() - 1);
      run = prev === iso(prior) ? run + 1 : 1;
      longest = Math.max(longest, run);
      prev = day;
    }
  }
  return longest;
}

function Ring({ value, size = 92 }: { value: number; size?: number }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const safe = Math.max(0, Math.min(100, value));
  return <svg aria-label={`${safe}% complete`} role="img" width={size} height={size} viewBox="0 0 100 100" className="shrink-0 -rotate-90">
    <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--chart-grid, rgba(54,210,255,.12))" strokeWidth="8" />
    <circle cx="50" cy="50" r={radius} fill="none" stroke={CYAN} strokeWidth="8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - safe / 100)} />
    <text x="50" y="53" textAnchor="middle" dominantBaseline="middle" className="rotate-90" transform="rotate(90 50 50)" fill="var(--text-strong)" fontSize="20" fontWeight="700">{safe}%</text>
  </svg>;
}

function panel(extra = "") {
  return `dashboard-panel ${extra}`;
}

function MiniRing({ value, size = 64 }: { value: number; size?: number }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const safe = Math.max(0, Math.min(100, value));
  return (
    <svg role="img" aria-label={`${safe}% complete`} width={size} height={size} viewBox="0 0 100 100" className="shrink-0">
      <circle cx="50" cy="50" r={r} fill="none" stroke="color-mix(in srgb, var(--line) 8%, transparent)" strokeWidth="9" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={CYAN} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - safe / 100)} transform="rotate(-90 50 50)" />
      <text x="50" y="51" textAnchor="middle" dominantBaseline="middle" fill="var(--text-strong)" fontSize="25" fontWeight="700">{safe}%</text>
    </svg>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="flex flex-1 items-center justify-center px-4 py-8 text-center text-xs text-[var(--text-muted-2)]">{text}</p>;
}

function CardHead({ icon: Icon, tone, title, sub, right }: { icon: typeof Target; tone: "goal" | "habit" | "task" | "activity"; title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span data-icon-tone={tone} className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-[var(--accent-label,var(--accent))]"><Icon className="h-5 w-5" strokeWidth={2} /></span>
        <div className="min-w-0"><h2 className="truncate text-sm font-semibold text-[var(--text-strong)]">{title}</h2>{sub && <p className="mt-0.5 text-[11px] text-[var(--text-muted-2)]">{sub}</p>}</div>
      </div>
      {right}
    </div>
  );
}

function ago(value: string, now: Date) {
  const mins = Math.max(0, Math.round((now.getTime() - new Date(value).getTime()) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return days === 1 ? "Yesterday" : `${days}d ago`;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [trendRange, setTrendRange] = useState<7 | 30 | 90>(30);
  const [weekSelection, setWeekSelection] = useState<"this" | "last">("this");
  const now = useMemo(() => new Date(), []);
  const today = iso(now);
  const dates = useMemo(() => {
    const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => shift(monday, i));
  }, [now]);
  const historyDates = useMemo(() => {
    const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return Array.from({ length: 84 }, (_, i) => shift(monday, i - 77));
  }, [now]);
  const historyStart = iso(historyDates[0]);
  const weekDays = dates.map(iso);
  const selectedWeekDates = weekSelection === "this" ? dates : dates.map((date) => shift(date, -7));

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const [s, t, h, l, g] = await Promise.all([
          fetch("/api/dashboard"),
          fetch("/api/tasks?sortBy=updated_at&sortOrder=desc"),
          fetch("/api/habits"),
          fetch(`/api/habits/logs?startDate=${historyStart}&endDate=${today}`),
          fetch("/api/goals"),
        ]);
        if (!live) return;
        if (s.ok) setStats(await s.json());
        if (t.ok) setTasks(await t.json());
        if (h.ok) setHabits(await h.json());
        if (l.ok) setLogs(await l.json());
        if (g.ok) setGoals(await g.json());
      } catch (e) { console.error(e); }
      finally { if (live) setLoaded(true); }
    };
    load();
    return () => { live = false; };
  }, [historyStart, today]);

  const uniqueHabits = useMemo(() => habits.filter((habit, index, all) =>
    all.findIndex((candidate) => normalize(candidate.name) === normalize(habit.name)) === index
  ), [habits]);
  const logsByHabit = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const log of logs) {
      const days = map.get(log.habit_id) ?? new Set<string>();
      days.add(log.completed_date.slice(0, 10));
      map.set(log.habit_id, days);
    }
    return map;
  }, [logs]);
  const streakByHabit = useMemo(() => {
    const map = new Map<string, number>();
    for (const habit of uniqueHabits) map.set(habit.id, getLocalStreakCount([...(logsByHabit.get(habit.id) ?? [])]));
    return map;
  }, [uniqueHabits, logsByHabit]);
  const streakOf = (habitId: string) => streakByHabit.get(habitId) ?? 0;
  const lastLoggedNote = (habitId: string) => {
    const days = logsByHabit.get(habitId);
    if (!days || !days.size) return "not logged yet";
    const latest = [...days].sort().pop() as string;
    const gap = Math.round((new Date(`${today}T12:00:00`).getTime() - new Date(`${latest}T12:00:00`).getTime()) / 86400000);
    if (gap <= 1) return "";
    return `last logged ${gap} days ago`;
  };
  const currentStreak = Math.max(0, ...uniqueHabits.map((habit) => streakOf(habit.id)));
  const longestStreak = maxStreakDays(logs);
  const weekChart = selectedWeekDates.map((date, i) => {
    const key = iso(date);
    const future = key > today;
    const completed = uniqueHabits.filter((habit) => logsByHabit.get(habit.id)?.has(key)).length;
    return { day: DAY_NAMES[i].toUpperCase(), date: date.getDate(), value: future ? null : uniqueHabits.length ? Math.round((completed / uniqueHabits.length) * 100) : 0, completed, future };
  });
  const completionPercentForRange = (start: Date, days: number) => {
    if (!uniqueHabits.length) return 0;
    let completed = 0;
    for (let i = 0; i < days; i++) {
      const key = iso(shift(start, i));
      completed += uniqueHabits.filter((habit) => logsByHabit.get(habit.id)?.has(key)).length;
    }
    return Math.round((completed / (uniqueHabits.length * days)) * 100);
  };
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const elapsedMonthDays = now.getDate();
  const currentMonthRate = completionPercentForRange(monthStart, elapsedMonthDays);
  const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previousMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  const previousMonthComparableDays = Math.min(elapsedMonthDays, previousMonthDays);
  const previousMonthRate = completionPercentForRange(previousMonthStart, previousMonthComparableDays);
  const monthlyChange = currentMonthRate - previousMonthRate;
  const monthStats = useMemo(() => {
    const monthKeys = [...new Set(historyDates.filter((date) => date.getDate() === 1).map((date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`))];
    return monthKeys.map((key) => {
      const [year, month] = key.split("-").map(Number);
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      const days = end.getDate();
      const inRange = start >= historyDates[0] && start <= now;
      let completed = 0;
      for (let i = 0; i < days; i++) {
        const date = shift(start, i);
        if (date > now) break;
        const dateKey = iso(date);
        completed += uniqueHabits.filter((habit) => logsByHabit.get(habit.id)?.has(dateKey)).length;
      }
      const elapsedDays = Math.min(days, start.getMonth() === now.getMonth() && start.getFullYear() === now.getFullYear() ? now.getDate() : days);
      const rate = uniqueHabits.length && elapsedDays ? Math.round((completed / (uniqueHabits.length * elapsedDays)) * 100) : 0;
      return { key, rate, inRange };
    });
  }, [historyDates, now, uniqueHabits, logsByHabit]);
  const bestMonthRate = monthStats.filter((item) => item.inRange).reduce((best, item) => Math.max(best, item.rate), 0);
  const weekTotal = weekDays.reduce((sum, day) => sum + uniqueHabits.filter((h) => logsByHabit.get(h.id)?.has(day)).length, 0);
  const weekPossible = uniqueHabits.length * 7;
  const weekPercent = weekPossible ? Math.round((weekTotal / weekPossible) * 100) : 0;
  const monthlyConsistency = currentMonthRate;
  const tasksDone = tasks.filter((task) => task.status === "completed").length;
  const tasksTotal = tasks.length;
  const taskPct = tasksTotal ? Math.round((tasksDone / tasksTotal) * 100) : 0;
  const rollingRate = (end: Date) => {
    if (!uniqueHabits.length) return null;
    let done = 0;
    for (let i = 0; i < 7; i++) { const key = iso(shift(end, -i)); done += uniqueHabits.filter((h) => logsByHabit.get(h.id)?.has(key)).length; }
    return Math.round((done / (uniqueHabits.length * 7)) * 100);
  };
  const habitWeek = rollingRate(now);
  const habitPrev = rollingRate(shift(now, -7));
  const habitDelta = habitWeek !== null && habitPrev !== null ? habitWeek - habitPrev : null;
  const goalRows = [...goals.filter((g) => g.status === "active")].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 4);
  const localDay = (v: string) => iso(new Date(v));
  const dueToday = tasks.filter((t) => t.deadline && localDay(t.deadline) <= today && (t.status !== "completed" || localDay(t.deadline) === today));
  const fallbackOpen = !dueToday.length;
  const todayList = (fallbackOpen ? tasks.filter((t) => t.status !== "completed") : dueToday).slice(0, 6);
  const todayDone = todayList.filter((t) => t.status === "completed").length;
  const trendData = useMemo(() => {
    const out: { label: string; value: number; done: number; total: number }[] = [];
    for (let i = trendRange - 1; i >= 0; i--) {
      const d = shift(new Date(), -i);
      const key = iso(d);
      const created = tasks.filter((t) => localDay(t.created_at) <= key);
      const done = created.filter((t) => t.status === "completed" && localDay(t.updated_at) <= key).length;
      out.push({ label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), value: created.length ? Math.round((done / created.length) * 100) : 0, done, total: created.length });
    }
    return out;
  }, [tasks, trendRange]);
  const activity = useMemo(() => {
    const items: { at: string; text: string; icon: typeof Flame }[] = [];
    for (const t of tasks) if (t.status === "completed") items.push({ at: t.updated_at, text: `Completed "${t.title}"`, icon: CheckSquare });
    const names = new Map(habits.map((h) => [h.id, h.name]));
    for (const l of logs) if (names.has(l.habit_id)) items.push({ at: l.created_at, text: `Logged "${names.get(l.habit_id)}"`, icon: Flame });
    for (const g of goals) items.push({ at: g.updated_at, text: g.status === "completed" ? `Completed goal "${g.title}"` : `Updated goal "${g.title}" (${g.progress}%)`, icon: Target });
    return items.sort((a, b) => b.at.localeCompare(a.at));
  }, [tasks, habits, logs, goals]);
  const activityShown = activity.slice(0, showAllActivity ? 15 : 5);
  const heatmapWeeks = Array.from({ length: 12 }, (_, weekIndex) =>
    Array.from({ length: 7 }, (_, dayIndex) => historyDates[weekIndex * 7 + dayIndex])
  );
  const monthLabels = heatmapWeeks.map((week, index) => {
    const monthDay = week.find((date) => date.getDate() === 1);
    if (monthDay) return monthDay.toLocaleDateString("en", { month: "short" }).toUpperCase();
    if (index === 0) return week[0].toLocaleDateString("en", { month: "short" }).toUpperCase();
    return "";
  });

  return <div className="dashboard-redesign min-h-screen space-y-4 bg-[var(--bg)] text-[var(--text-strong)] sm:space-y-5" style={{ "--dash-accent": CYAN } as React.CSSProperties}>
    <style jsx global>{`
      body:has(.dashboard-redesign) > div:not([data-rht-toaster]) { background: var(--bg) !important; }
      body:has(.dashboard-redesign) > [data-rht-toaster] { background: transparent !important; pointer-events: none; }
      body:has(.dashboard-redesign) > [data-rht-toaster]:empty { z-index: 0 !important; }
      body:has(.dashboard-redesign) header h1 { color: var(--text-strong) !important; }
      body:has(.dashboard-redesign) header a,
      body:has(.dashboard-redesign) header button { color: var(--text-4) !important; }
    `}</style>
    <style jsx global>{`
      .dashboard-redesign .dash-accent { color: ${CYAN}; }
      .dashboard-redesign .dash-glow { box-shadow: 0 0 22px rgba(54,210,255,.08), inset 0 0 18px rgba(54,210,255,.025); }
      .dashboard-redesign .dash-kicker { color: var(--accent-tint); font-size: 11px; letter-spacing: .16em; text-transform: uppercase; font-weight: 600; }
      .dashboard-redesign .dash-gridline { stroke: color-mix(in srgb, var(--line) 8%, transparent); }
      .dashboard-redesign .dash-axis { fill: ${MUTED}; font-size: 10px; }
      .dashboard-redesign .recharts-cartesian-axis-tick-value { fill: var(--text-3); }
    `}</style>

    <section className="relative isolate -mx-4 -mt-20 flex flex-col justify-center overflow-hidden px-6 pt-40 pb-28 sm:aspect-[3/1] sm:px-8 sm:pt-24 sm:pb-8 lg:-mx-6 lg:-mt-[5.5rem] lg:px-10 lg:pt-28 lg:pb-10">
      <CosmicBackdrop />
      <div className="relative w-full max-w-3xl self-start text-left sm:w-[52%]">
        <p className="dash-kicker mb-3">Your discipline dashboard</p>
        <h1 className="dash-headline max-w-2xl text-4xl font-extrabold uppercase leading-[.98] tracking-tight text-[var(--text-strong)] sm:text-5xl lg:text-6xl">
          <span>Discipline today,</span><br />
          <span className="dash-accent">freedom</span>{" "}
          <span>tomorrow.</span>
        </h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--text-4)] sm:text-base">Discipline is the bridge between <span className="text-[var(--accent-tint)]">goals</span> and accomplishment.</p>
      </div>
    </section>

    <section className="dash-stats grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 [&>*]:min-w-0">
      <RevealSection repeat className={`${panel("flex items-center justify-between gap-3 p-4")}`}>
        <div className="min-w-0"><p className="text-xs text-[var(--text-4)]">Tasks Completed</p><p className="mt-1 text-2xl font-bold">{tasksDone}<span className="text-base font-medium text-[var(--text-muted-2)]"> / {tasksTotal}</span></p></div>
        <MiniRing value={taskPct} />
      </RevealSection>
      <RevealSection repeat className={`${panel("p-4")}`}>
        <p className="text-xs text-[var(--text-4)]">Habit Consistency</p>
        <p className="mt-1 text-2xl font-bold">{habitWeek === null ? "--" : `${habitWeek}%`}</p>
        <p className="mt-1 text-[11px] text-[var(--text-muted-2)]">{habitDelta === null ? "No habit data yet" : <><span className="font-semibold text-[var(--accent-label,var(--accent))]">{habitDelta >= 0 ? "+" : ""}{habitDelta}%</span> vs last month</>}</p>
      </RevealSection>
      <RevealSection repeat className={`${panel("flex items-center justify-between gap-3 p-4")}`}>
        <div><p className="text-xs text-[var(--text-4)]">Current Streak</p><p className="mt-1 text-2xl font-bold">{currentStreak}<span className="text-base font-medium text-[var(--text-muted-2)]"> {currentStreak === 1 ? "Day" : "Days"}</span></p></div>
        <Flame data-stat-icon="streak" className="h-9 w-9 shrink-0 text-[var(--accent-label,var(--accent))]" strokeWidth={2} />
      </RevealSection>
      <RevealSection repeat className={`${panel("flex items-center justify-between gap-3 p-4")}`}>
        <div><p className="text-xs text-[var(--text-4)]">Longest Streak</p><p className="mt-1 text-2xl font-bold">{longestStreak}<span className="text-base font-medium text-[var(--text-muted-2)]"> {longestStreak === 1 ? "Day" : "Days"}</span></p></div>
        <Trophy data-stat-icon="record" className="h-9 w-9 shrink-0 text-[var(--accent-label,var(--accent))]" strokeWidth={2} />
      </RevealSection>
    </section>

    <section className="dashboard-details grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
      <RevealSection repeat className={`${panel("flex flex-col p-5")}`}>
        <CardHead tone="goal" icon={Target} title="Goal Progress" sub="Your active goals" right={<Link href="/goals" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-label,var(--accent))] hover:text-[var(--accent-tint)]">View Goals <ArrowUpRight className="h-3 w-3" /></Link>} />
        {goalRows.length ? (
          <ul className="space-y-4">
            {goalRows.map((g) => (
              <li key={g.id}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="truncate text-[var(--text-soft)]">{g.title}</span><span className="shrink-0 font-semibold text-[var(--text-strong)]">{g.progress}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--line)_8%,transparent)]"><div className="dash-goal-fill h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.max(0, Math.min(100, g.progress))}%` }} /></div>
              </li>
            ))}
          </ul>
        ) : <Empty text={loaded ? "No active goals yet. Create one in Goals." : "Loading..."} />}
      </RevealSection>

      <RevealSection repeat className={`${panel("flex flex-col p-5")}`}>
        <CardHead tone="habit" icon={Activity} title="Weekly Habit Consistency" sub={weekSelection === "this" ? "Completion rate, this week" : "Completion rate, last week"} right={<label className="relative shrink-0"><span className="sr-only">Select week</span><select value={weekSelection} onChange={(event) => setWeekSelection(event.target.value as "this" | "last")} className="appearance-none rounded-lg border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[var(--surface-sunk)] py-1 pl-2.5 pr-6 text-[10px] font-medium text-[var(--text-4)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"><option value="this">This Week</option><option value="last">Last Week</option></select><span aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-[var(--text-4)]">⌄</span></label>} />
        {uniqueHabits.length ? (
          <div className="dash-plot h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekChart} margin={{ top: 18, right: 4, left: -6, bottom: 0 }} barCategoryGap="22%">
                <CartesianGrid vertical={false} stroke="var(--chart-grid, rgba(255,255,255,.07))" />
                <XAxis dataKey="day" tick={{ fill: "var(--text-3)", fontSize: 12, fontWeight: 500 }} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: "var(--text-3)", fontSize: 12, fontWeight: 500 }} tickLine={false} axisLine={false} width={46} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,.04)" }} formatter={(v, _n, item) => item.payload.future ? ["Upcoming", ""] : [`${v}% (${item.payload.completed} / ${uniqueHabits.length} habits)`, "Completion"]} contentStyle={{ background: "#0F1424", border: "1px solid rgba(54,210,255,.24)", borderRadius: 10, color: "#f0f2e9", fontSize: 12 }} />
                <Bar dataKey="value" fill={CYAN} radius={[5, 5, 0, 0]} maxBarSize={30} isAnimationActive={false}>
                  <LabelList dataKey="value" position="top" formatter={(v) => (v === null || v === undefined ? "" : `${v}%`)} fill="var(--accent-label,var(--accent-tint))" fontSize={12} fontWeight={700} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <Empty text={loaded ? "Add a habit to see your weekly consistency." : "Loading..."} />}
      </RevealSection>

      <RevealSection repeat className={`${panel("flex flex-col p-5")}`}>
        <CardHead tone="task" icon={CheckSquare} title="Today's Tasks" sub={todayList.length ? (fallbackOpen ? "Nothing due today, showing open tasks" : `${todayDone} of ${todayList.length} completed`) : undefined} />
        {todayList.length ? (
          <ul>
              {todayList.map((t) => {
                const done = t.status === "completed";
                return (
                  <li key={t.id} className="flex items-center gap-3 py-2 text-xs">
                    <span aria-hidden="true" className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${done ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--dashboard-check,var(--text))]" : "border-[color-mix(in_srgb,var(--line)_25%,transparent)]"}`}>{done && <svg viewBox="0 0 12 12" className="h-3 w-3"><path d="M2.5 6.5l2.2 2.2L9.5 3.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
                    <span className={`truncate ${done ? "text-[var(--text-muted-3)] line-through" : "text-[var(--text-soft)]"}`}>{t.title}</span>
                  </li>
                );
              })}
          </ul>
        ) : <Empty text={loaded ? "No open tasks. Add one in Tasks." : "Loading..."} />}
      </RevealSection>
    </section>

    <section className="dashboard-details grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
      <RevealSection repeat className={`${panel("p-4 sm:p-5 lg:col-span-2")}`}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div><p className="dash-kicker">Productivity trend</p><p className="mt-1 text-xs text-[var(--text-muted-2)]">Task completion rate over time</p></div>
          <div className="inline-flex shrink-0 rounded-lg border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[var(--surface-sunk)] p-0.5">{([7, 30, 90] as const).map((r) => <button key={r} onClick={() => setTrendRange(r)} aria-pressed={trendRange === r} className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${trendRange === r ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--text-4)] hover:text-[var(--text-white)]"}`}>{r}D</button>)}</div>
        </div>
        <div className="dash-plot h-48 sm:h-56">
          <ResponsiveContainer width="100%" height="100%"><AreaChart data={trendData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs><linearGradient id="dashboardTrendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CYAN} stopOpacity={0.24} /><stop offset="100%" stopColor={CYAN} stopOpacity={0.015} /></linearGradient></defs>
            <CartesianGrid vertical={false} stroke="var(--chart-grid, rgba(255,255,255,.07))" />
            <XAxis dataKey="label" interval={trendRange === 7 ? 0 : trendRange === 30 ? 4 : 13} tick={{ fill: "var(--text-3)", fontSize: 12, fontWeight: 500 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(value) => `${value}%`} tick={{ fill: "var(--text-3)", fontSize: 12, fontWeight: 500 }} tickLine={false} axisLine={false} width={46} />
            <Tooltip formatter={(value, _n, item) => [`${value}% (${item.payload.done} of ${item.payload.total} tasks)`, "Completion rate"]} contentStyle={{ background: "#0F1424", border: "1px solid rgba(54,210,255,.24)", borderRadius: 10, color: "#f0f2e9", fontSize: 12 }} />
            <Area isAnimationActive={false} type="monotone" dataKey="value" stroke={CYAN} strokeWidth={2.5} fill="url(#dashboardTrendFill)" dot={trendRange === 7 ? { r: 3, fill: CYAN, stroke: "#0F1424", strokeWidth: 2 } : false} />
          </AreaChart></ResponsiveContainer>
        </div>
      </RevealSection>
      <RevealSection repeat className={`${panel("flex flex-col p-4 sm:p-5")}`}>
        <CardHead tone="activity" icon={Zap} title="Recent Activity" sub="Latest tasks, habits and goals" right={activity.length > 5 ? <button onClick={() => setShowAllActivity((v) => !v)} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-label,var(--accent))] hover:text-[var(--accent-tint)]">{showAllActivity ? "Show less" : "View All"} <ArrowUpRight className="h-3 w-3" /></button> : undefined} />
        {activityShown.length ? <ul>{activityShown.map((a, i) => { const Icon = a.icon; return <li key={`${a.at}-${i}`} className="flex items-center gap-3 py-2.5 text-xs"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-[var(--accent-label,var(--accent))]"><Icon className="h-4 w-4" strokeWidth={2} /></span><span className="min-w-0 flex-1 truncate text-[var(--text-soft)]">{a.text}</span><span className="shrink-0 text-[11px] text-[var(--text-muted-2)]">{ago(a.at, now)}</span></li>; })}</ul> : <Empty text={loaded ? "No activity yet. Complete a task or log a habit." : "Loading..."} />}
      </RevealSection>
    </section>

    <section className={panel("dash-modules p-4 sm:p-5")}>
      <div className="mb-4 flex items-end justify-between gap-3"><div><p className="dash-kicker">Modules</p><h2 className="mt-1 text-xl font-bold text-[var(--text)]">Your habits, in motion</h2></div><a href="/habits" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-label,var(--accent))] hover:text-[var(--accent-tint)]">All habits <ArrowUpRight className="h-3.5 w-3.5" /></a></div>
      {uniqueHabits.length ? <div className="dash-habits grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {uniqueHabits.map((habit) => {
          const days = logsByHabit.get(habit.id) ?? new Set<string>();
          const complete = weekDays.filter((day) => days.has(day)).length;
          const ratio = Math.round(complete / 7 * 100);
          const Icon = getHabitIcon(habit);
          return <RevealSection repeat as="article" key={habit.id} className="rounded-xl bg-[var(--wash)] p-4">
            <div className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2"><Icon className="h-4 w-4 shrink-0 text-[var(--accent-label,var(--accent))]" /><h3 className="truncate text-xs font-semibold uppercase tracking-wide text-[var(--text-soft)]">{habit.name}</h3></div><span className="flex shrink-0 items-center gap-1 text-xs font-bold text-[var(--accent-label,var(--accent))]"><Flame className="h-3.5 w-3.5" />{streakOf(habit.id)}</span></div>
            <div className="mt-4 flex items-center justify-center"><Ring value={ratio} /></div>
            <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-[.14em] text-[var(--text-4)]">{complete} / 7 days</p>
            <div className="mt-3 grid grid-cols-7 gap-1.5">{dates.map((day, i) => {
              const isDone = days.has(iso(day));
              return <div key={iso(day)} className="flex flex-col items-center gap-1"><span className="text-[8px] text-[var(--text-muted-3)]">{SHORT_DAYS[i]}</span><span className={`h-4 w-full rounded-sm ${isDone ? "bg-[var(--accent)] shadow-[0_0_8px_rgba(54,210,255,.25)]" : "bg-[color-mix(in_srgb,var(--line)_7%,transparent)]"}`} aria-label={`${habit.name}, ${DAY_NAMES[i]} ${isDone ? "completed" : "not completed"}`} /></div>;
            })}</div>
            {habit.goal_days ? (() => { const prefix = iso(now).slice(0, 7); const done = [...days].filter((k) => k.startsWith(prefix)).length; return <div className="mt-3"><div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[.1em] text-[var(--text-4)]"><span>Monthly goal</span><span className="text-[var(--accent-label,var(--accent))]">{done}/{habit.goal_days} days</span></div></div>; })() : null}
            <p className="mt-3 truncate text-[10px] text-[var(--text-muted-2)]">{habit.frequency} · {habit.description || "Keep showing up"}</p>
          </RevealSection>;
        })}
      </div> : <p className="px-4 py-8 text-center text-sm text-[var(--text-muted-2)]">No habits yet. Add one to start building your streak.</p>}
    </section>

    <div className="dash-summary">
      <RevealSection repeat aria-label="Consistency" className={panel("dashboard-chart p-4 sm:p-5")}>
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="dash-kicker">Consistency</h2>
              <div className="flex items-center gap-1 text-[11px] font-semibold uppercase text-[var(--text-3)]">
                Less
                {HEATMAP_COLORS.map((color) => <span key={color} aria-hidden="true" className="size-2 rounded-[1px]" style={{ backgroundColor: color }} />)}
                More
              </div>
            </div>
            <div className="overflow-x-auto pb-1">
              <div className="dash-heatmap grid w-max grid-flow-col grid-cols-[1.75rem_repeat(12,1rem)] grid-rows-[1rem_repeat(7,1rem)] gap-1 text-[10px] font-medium uppercase text-[var(--text-3)] sm:grid-cols-[1.5rem_repeat(12,1.125rem)] sm:grid-rows-[1rem_repeat(7,1.125rem)]" aria-label="Habit consistency over the last 12 weeks">
                <span />
                {DAY_NAMES.map((day) => <span key={day} className="self-center">{["Mon", "Wed", "Fri"].includes(day) ? day : ""}</span>)}
                {heatmapWeeks.map((week, i) => (
                  <div key={iso(week[0])} className="contents">
                    <span>{monthLabels[i]}</span>
                    {week.map((day) => {
                      const amount = uniqueHabits.filter((habit) => logsByHabit.get(habit.id)?.has(iso(day))).length;
                      const level = Math.ceil(3 * amount / (uniqueHabits.length || 1));
                      const future = day > now;
                      const label = iso(day) + (future ? " · Upcoming" : " · " + amount + " of " + uniqueHabits.length + " habits logged");
                      return <span key={iso(day)} role="img" aria-label={label} title={label}
                        className={future ? "rounded border border-dashed border-[var(--heat-outline)]" : "rounded border border-[color-mix(in_srgb,var(--heat-outline)_65%,transparent)]"}
                        style={{ backgroundColor: future ? undefined : HEATMAP_COLORS[level] }} />;
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-6 pt-4 md:mt-5 md:mb-3 md:flex-col md:justify-between md:py-1 md:pl-5">
            <div><p className="text-[9px] font-medium uppercase tracking-wide text-[var(--text-muted-2)] sm:text-[10px]">This Month</p><p className="mt-1 text-2xl font-extrabold leading-none text-[var(--accent-label,var(--accent))] sm:text-3xl">{monthlyConsistency}%</p><p className="mt-1 text-[8px] uppercase text-[var(--text-muted-3)] sm:text-[9px]">Consistency</p></div>
            <div><p className="text-[9px] font-medium uppercase tracking-wide text-[var(--text-muted-2)] sm:text-[10px]">Best Month</p><p className="mt-1 text-2xl font-extrabold leading-none text-[var(--text-soft)] sm:text-3xl">{bestMonthRate}%</p><p className="mt-1 text-[8px] uppercase text-[var(--text-muted-3)] sm:text-[9px]">Consistency</p></div>
          </div>
        </div>
      </RevealSection>

      <RevealSection repeat className={panel("dash-streaks p-4 sm:p-5")}>
        <div className="mb-4 flex items-center justify-between"><div><p className="dash-kicker">Streaks</p><p className="mt-1 text-xs text-[var(--text-muted-2)]">Current runs by habit</p></div><Flame className="h-5 w-5 text-[var(--accent-label,var(--accent))]" /></div>
        <ul className="space-y-3">{[...uniqueHabits].sort((a, b) => streakOf(b.id) - streakOf(a.id)).map((habit) => <li key={habit.id} className="flex items-center justify-between gap-3 pb-2"><span className="flex min-w-0 items-center gap-2 text-sm text-[var(--text-soft)]"><Flame className="h-4 w-4 shrink-0 text-[var(--accent-label,var(--accent))]" /><span className="truncate">{habit.name}</span></span>{streakOf(habit.id) === 0 && <span className="ml-auto shrink-0 whitespace-nowrap text-[11px] font-medium text-[var(--text-muted-2)]">{lastLoggedNote(habit.id)}</span>}<span className="shrink-0 text-xs font-bold text-[var(--accent-label,var(--accent))]">{streakOf(habit.id)} days</span></li>)}{!uniqueHabits.length && <li className="py-4 text-center text-sm text-[var(--text-muted-2)]">No streaks yet. Log a habit to start one.</li>}</ul>
      </RevealSection>
    </div>

    <footer className={`${panel("flex flex-col items-center gap-2 px-5 py-4 text-center sm:flex-row sm:justify-between")}`}><p className="text-[10px] font-semibold uppercase tracking-[.28em] text-[var(--text-4)]">Discipline is choosing what you want most</p><p className="text-xs italic text-[var(--text-3)]">“Small steps every day add up to big change.”</p></footer>
  </div>;
}
