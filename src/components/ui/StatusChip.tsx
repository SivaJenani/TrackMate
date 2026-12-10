"use client";

import { daysSinceDone, effectiveState } from "@/lib/work-state";
import type { WorkState, WorkStateFields } from "@/lib/work-state";

const META = {
  idle: { label: "Start", cls: "border-white/15 text-[#86969c] hover:border-[#36d2ff] hover:text-[#36d2ff]", dot: "bg-[#5f6f76]" },
  in_progress: { label: "In progress", cls: "border-[#36d2ff]/50 bg-[#36d2ff]/10 text-[#36d2ff]", dot: "bg-[#36d2ff]" },
  paused: { label: "Paused", cls: "border-[#7f9cff]/40 bg-[#7f9cff]/10 text-[#9db2ff]", dot: "bg-[#7f9cff]" },
  active: { label: "Active", cls: "border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]", dot: "bg-[#34D399]" },
} as const;

/**
 * Habit chips are read from tick history only; work_state is never used for habits.
 *  - never ticked            -> no chip (nothing to say yet)
 *  - ticked before, gap > 1  -> Paused (it was going, then stopped)
 *  - ticked today/yesterday with a 2+ day streak -> Active
 */
export function habitChipState(streak: number | null, lastDone: string | null, now = new Date()): "active" | "paused" | null {
  if (!lastDone) return null;
  if (daysSinceDone(lastDone, now) > 1) return "paused";
  return (streak ?? 0) >= 2 ? "active" : null;
}

function habitChipTitle(state: "active" | "paused", streak: number | null, lastDone: string, now = new Date()): string {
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
        className={`inline-flex shrink-0 items-center rounded-full border text-[11px] font-medium ${compact ? "h-5 w-5 justify-center" : "gap-1.5 px-2 py-0.5"} ${dm.cls}`}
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
      className={`inline-flex shrink-0 items-center rounded-full border text-[11px] font-medium transition-colors ${compact ? "h-5 w-5 justify-center" : "gap-1.5 px-2 py-0.5"} ${m.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot} ${state === "in_progress" ? "animate-pulse" : ""}`} />
      {compact ? null : m.label}
    </button>
  );
}
