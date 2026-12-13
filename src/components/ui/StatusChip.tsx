"use client";

import { daysSinceDone, effectiveState } from "@/lib/work-state";
import type { WorkState, WorkStateFields } from "@/lib/work-state";

const META = {
  idle: { label: "Start", cls: "text-[#7d8e94] hover:text-[var(--accent)]", dot: "bg-[var(--text-faint-2)]" },
  in_progress: { label: "In progress", cls: "text-[var(--accent)]", dot: "bg-[var(--accent)]" },
  paused: { label: "Paused", cls: "text-[#9db2ff]", dot: "bg-[#7f9cff]" },
  active: { label: "Active", cls: "text-[var(--mint)]", dot: "bg-[var(--mint)]" },
} as const;

/**
 * Habit chips are read from tick history only; work_state is never used for habits.
 *  - never ticked               -> no chip (nothing to say yet)
 *  - ticked today or yesterday  -> Active, no streak length required
 *  - last tick 2+ days ago      -> Paused (it was going, then stopped)
 */
export function habitChipState(streak: number | null, lastDone: string | null, now = new Date()): "active" | "paused" | null {
  if (!lastDone) return null;
  return daysSinceDone(lastDone, now) > 1 ? "paused" : "active";
}

export function habitChipTitle(state: "active" | "paused", streak: number | null, lastDone: string, now = new Date()): string {
  const gap = daysSinceDone(lastDone, now);
  const when = gap === 0 ? "today" : gap === 1 ? "yesterday" : `${gap} days ago`;
  return state === "active" ? `Active · ${streak ?? 0}-day streak, last done ${when}` : `Paused · last done ${when}`;
}

export function StatusChip({ item, onClick, compact = false, streak = null, lastDone = null }: { item: WorkStateFields; onClick?: () => void; compact?: boolean; streak?: number | null; lastDone?: string | null }) {
  // Habits: chip comes from the tick history passed in, and is display-only.
  if (streak !== null || lastDone !== null) {
    const derived = habitChipState(streak, lastDone);
    if (!derived) return null;
    const dm = META[derived];
    return (
      <span
        title={lastDone ? habitChipTitle(derived, streak, lastDone) : dm.label}
        aria-label={`Status: ${dm.label}`}
        className={`inline-flex shrink-0 items-center text-[11px] font-medium leading-4 ${compact ? "h-4 w-4 justify-center" : "gap-1.5"} ${dm.cls}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${dm.dot}`} />
        {compact ? null : dm.label}
      </span>
    );
  }

  const state: WorkState = effectiveState(item);
  const m = META[state];
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      title="Click to change status (Start, In progress, Paused)"
      aria-label={`Status: ${m.label}. Click to change`}
      className={`inline-flex shrink-0 items-center text-[11px] font-medium leading-4 transition-colors ${compact ? "h-4 w-4 justify-center" : "gap-1.5"} ${m.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot} ${state === "in_progress" ? "animate-pulse" : ""}`} />
      {compact ? null : m.label}
    </button>
  );
}
