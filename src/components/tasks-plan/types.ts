// Shared shape for the three Tasks-page planner layouts, so the one she picks
// can be wired to the real page state without rewriting it.
export type PlanRow = {
  id: string;
  title: string;
  done: boolean;
  kind: "task" | "habit";
  start: string; // "09:00", empty when the row has no slot
  end: string; // "10:00", may be empty
  dueLabel: string | null;
  dueTone?: "accent" | "muted" | "danger";
  habitColor?: string;
  icon?: string | null; // habit's chosen icon name; tasks ignore it
};

export type PlanData = {
  planStr: string;
  dateLabel: string;
  shortLabel: string;
  isToday: boolean;
  todayStr: string;
  tomorrowStr: string;
  done: number;
  total: number;
  left: number;
  overdue: number;
  habitsDone: number;
  habitsTotal: number;
  timed: PlanRow[];
  anytime: PlanRow[];
  later: { id: string; title: string; label: string }[];
};

export type PlanHandlers = {
  onPickDate: (value: string) => void;
  onToggle: (row: PlanRow) => void;
  onEdit: (row: PlanRow) => void;
  onRemove: (row: PlanRow) => void;
  onAdd: (title: string, start: string, end: string) => void;
};

export const clockLabel = (v: string) => {
  if (!v) return "";
  const [h, m] = v.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
};

export const rangeLabel = (row: PlanRow) => {
  if (!row.start) return "";
  return row.end ? `${clockLabel(row.start)} – ${clockLabel(row.end)}` : clockLabel(row.start);
};

// Compact form for a narrow column: one AM/PM suffix when both ends share it.
export const compactRange = (row: PlanRow) => {
  if (!row.start) return "";
  if (!row.end) return clockLabel(row.start);
  const a = clockLabel(row.start);
  const b = clockLabel(row.end);
  const sameHalf = a.endsWith("AM") === b.endsWith("AM");
  if (!sameHalf) return `${a}–${b}`;
  return `${a.replace(/\s?(AM|PM)$/, "")}–${b}`;
};

export const dueClass = (tone?: PlanRow["dueTone"]) =>
  tone === "danger" ? "font-semibold text-[var(--err-text)]" : tone === "accent" ? "text-[var(--accent)]" : "text-[var(--text-muted-3)]";
