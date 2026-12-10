// Which habits the user pulled into a given day's plan.
// Habits have no planned_for column and we are not changing the schema, so the
// selection lives in the browser, keyed by date. Ticking the habit itself still
// goes through habit_logs, so the Habits page sees it as done.

const KEY = "trackmate.today-plan.v1";
export const TODAY_PLAN_EVENT = "trackmate:today-plan-change";

type Plan = Record<string, string[]>;

function read(): Plan {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Plan) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function write(plan: Plan) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(plan));
  } catch {
    // storage full or blocked: the in-memory view still updates for this tab
  }
  window.dispatchEvent(new Event(TODAY_PLAN_EVENT));
}

export function getTodayHabits(dateStr: string): string[] {
  return read()[dateStr] ?? [];
}

export function setHabitToday(habitId: string, dateStr: string, on: boolean) {
  const plan = read();
  const ids = new Set(plan[dateStr] ?? []);
  if (on) ids.add(habitId);
  else ids.delete(habitId);
  plan[dateStr] = [...ids];

  // keep a week of days at most
  const kept: Plan = {};
  for (const day of Object.keys(plan).sort().slice(-7)) kept[day] = plan[day];
  write(kept);
}

export function clearTodayPlan(dateStr: string) {
  const plan = read();
  if (!plan[dateStr]) return;
  delete plan[dateStr];
  write(plan);
}

export function onTodayPlanChange(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(TODAY_PLAN_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(TODAY_PLAN_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
