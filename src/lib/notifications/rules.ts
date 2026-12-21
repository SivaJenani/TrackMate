// What counts as a task or goal notification. Pure functions, no I/O, so the
// rules can be checked on their own.

export type NotificationType = "task" | "goal" | "system";

export type RuleKind =
  | "task_due_today"
  | "task_overdue"
  | "task_unfinished_today"
  | "task_unfinished_yesterday"
  | "goal_due_soon"
  | "goal_stale"
  | "goal_completed"
  | "reengage";

export interface NotificationItem {
  kind: RuleKind;
  type: NotificationType;
  title: string;
  message: string;
  names: string[];
}

export interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  status: string;
  deadline: string | null;
  planned_for: string | null;
}

export interface GoalRow {
  id: string;
  user_id: string;
  title: string;
  status: string;
  progress: number | null;
  target_date: string | null;
  updated_at: string | null;
}

export const GOAL_DUE_SOON_DAYS = [7, 3, 1, 0];
export const GOAL_STALE_DAYS = 14;
export const REENGAGE_AFTER_DAYS = 3;

export function dateInTz(iso: string, tz: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: tz });
}

export function shiftDate(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

function list(names: string[], max = 3): string {
  if (names.length <= max) return names.join(", ");
  return `${names.slice(0, max).join(", ")} and ${names.length - max} more`;
}

function plural(n: number, one: string, many: string) {
  return n === 1 ? one : many;
}

function goalLine(goal: GoalRow, daysLeft: number) {
  const progress = Math.max(0, Math.min(100, Math.round(goal.progress ?? 0)));
  if (daysLeft === 0) return `${goal.title} is due today (${progress}% done).`;
  if (daysLeft === 1) return `${goal.title} is due tomorrow (${progress}% done).`;
  return `${goal.title} is due in ${daysLeft} days (${progress}% done).`;
}

// 8 AM: what today asks for, what slipped, and how the goals stand.
export function morningItems(tasks: TaskRow[], goals: GoalRow[], today: string, tz: string, now = Date.now()): NotificationItem[] {
  const items: NotificationItem[] = [];

  // A task shows up once, in the first section that fits it: due today, then
  // overdue, then the leftovers from earlier days.
  const claimed = new Set<string>();
  const dueToday = tasks.filter((t) => t.status !== "completed" && t.deadline && dateInTz(t.deadline, tz) === today);
  dueToday.forEach((t) => claimed.add(t.id));
  if (dueToday.length) {
    const names = dueToday.map((t) => t.title);
    items.push({
      kind: "task_due_today",
      type: "task",
      title: "Tasks due today",
      message: `${names.length} ${plural(names.length, "task", "tasks")} due today: ${list(names)}.`,
      names,
    });
  }

  const overdue = tasks.filter(
    (t) => t.status !== "completed" && !claimed.has(t.id) && t.deadline && dateInTz(t.deadline, tz) < today
  );
  overdue.forEach((t) => claimed.add(t.id));
  if (overdue.length) {
    const names = overdue.map((t) => t.title);
    items.push({
      kind: "task_overdue",
      type: "task",
      title: "Tasks overdue",
      message: `${names.length} ${plural(names.length, "task", "tasks")} overdue: ${list(names)}. Open Tasks to reschedule.`,
      names,
    });
  }

  const yesterday = tasks.filter(
    (t) => t.status !== "completed" && !claimed.has(t.id) && t.planned_for && t.planned_for < today
  );
  if (yesterday.length) {
    const names = yesterday.map((t) => t.title);
    items.push({
      kind: "task_unfinished_yesterday",
      type: "task",
      title: "Couldn't complete yesterday's tasks",
      message: `${names.length} ${plural(names.length, "task", "tasks")} from an earlier day ${plural(names.length, "was", "were")} not completed: ${list(names)}. Open Tasks to move ${plural(names.length, "it", "them")} to today.`,
      names,
    });
  }

  const dueSoon = goals.filter((g) => {
    if (g.status !== "active" || !g.target_date) return false;
    const daysLeft = daysBetween(today, g.target_date.slice(0, 10));
    return GOAL_DUE_SOON_DAYS.includes(daysLeft);
  });
  if (dueSoon.length) {
    const names = dueSoon.map((g) => g.title);
    items.push({
      kind: "goal_due_soon",
      type: "goal",
      title: "Goal deadline approaching",
      message:
        dueSoon
          .slice(0, 3)
          .map((g) => goalLine(g, daysBetween(today, (g.target_date as string).slice(0, 10))))
          .join(" ") + (dueSoon.length > 3 ? ` And ${dueSoon.length - 3} more.` : ""),
      names,
    });
  }

  const stale = goals.filter((g) => {
    if (g.status !== "active" || (g.progress ?? 0) >= 100 || !g.updated_at) return false;
    return (now - Date.parse(g.updated_at)) / 86400000 >= GOAL_STALE_DAYS;
  });
  if (stale.length) {
    const names = stale.map((g) => g.title);
    items.push({
      kind: "goal_stale",
      type: "goal",
      title: "Goal needs attention",
      message: stale
        .slice(0, 3)
        .map((g) => {
          const days = Math.floor((now - Date.parse(g.updated_at as string)) / 86400000);
          return `${g.title} hasn't moved in ${days} days (${Math.round(g.progress ?? 0)}% done).`;
        })
        .join(" ") + (stale.length > 3 ? ` And ${stale.length - 3} more.` : ""),
      names,
    });
  }

  return items;
}

// 8 PM: the day's plan, still open.
export function eveningItems(tasks: TaskRow[], today: string): NotificationItem[] {
  const open = tasks.filter((t) => t.status !== "completed" && t.planned_for === today);
  if (!open.length) return [];
  const names = open.map((t) => t.title);
  return [
    {
      kind: "task_unfinished_today",
      type: "task",
      title: "Tasks not finished today",
      message: `${names.length} ${plural(names.length, "task", "tasks")} in Today's Plan not finished yet: ${list(names)}. Open Tasks to move ${plural(names.length, "them", "it")} to tomorrow.`,
      names,
    },
  ];
}

// Sent the moment a goal is marked complete.
export function goalCompletedItem(goal: { title: string }): NotificationItem {
  return {
    kind: "goal_completed",
    type: "goal",
    title: "Goal completed",
    message: `${goal.title} is complete. That one's done.`,
    names: [goal.title],
  };
}

// Only added to a digest that already has something in it, so nobody gets a
// "you have nothing waiting" mail. At most once a week (see the quiet window
// in deliver.ts).
export function reengageItem(pending: TaskRow[], goals: GoalRow[], lastSignInAt: string | null, now = Date.now()): NotificationItem | null {
  if (!lastSignInAt) return null;
  const days = Math.floor((now - Date.parse(lastSignInAt)) / 86400000);
  if (days < REENGAGE_AFTER_DAYS) return null;
  const names = [...pending.map((t) => t.title), ...goals.map((g) => g.title)];
  if (!names.length) return null;
  return {
    kind: "reengage",
    type: "system",
    title: "A few things are waiting",
    message: `It's been ${days} days since you opened TrackMate. The list above is still yours when you're ready.`,
    names: [],
  };
}
