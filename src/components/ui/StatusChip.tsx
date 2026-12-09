"use client";

import { daysSinceDone, effectiveState } from "@/lib/work-state";
import type { WorkState, WorkStateFields } from "@/lib/work-state";

const META = {
  idle: { label: "Start", cls: "border-white/15 text-[#86969c] hover:border-[#36d2ff] hover:text-[#36d2ff]", dot: "bg-[#5f6f76]" },
  in_progress: { label: "In progress", cls: "border-[#36d2ff]/50 bg-[#36d2ff]/10 text-[#36d2ff]", dot: "bg-[#36d2ff]" },
  paused: { label: "Paused", cls: "border-[#7f9cff]/40 bg-[#7f9cff]/10 text-[#9db2ff]", dot: "bg-[#7f9cff]" },
  active: { label: "Active", cls: "border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]", dot: "bg-[#34D399]" },
} as const;

export function StatusChip({ item, onClick, compact = false, streak = null, lastDone = null }: { item: WorkStateFields; onClick: () => void; compact?: boolean; streak?: number | null; lastDone?: string | null }) {
  let state: WorkState | "active" = effectiveState(item);
  // Daily items (habits with logs): done daily (streak >= 2) = Active; gap > 1 day since last done = Paused.
  if (streak != null || lastDone != null) {
    if ((streak ?? 0) >= 2) state = "active";
    else if (lastDone && daysSinceDone(lastDone) > 1) state = "paused";
  }
  const m = META[state];
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      title="Click to change status (Start, In progress, Paused)"
      aria-label={`Status: ${m.label}. Click to change`}
      className={`inline-flex shrink-0 items-center rounded-full border text-[11px] font-medium transition-colors ${compact ? "h-5 w-5 justify-center" : "gap-1.5 px-2 py-0.5"} ${m.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot} ${state === "in_progress" ? "animate-pulse" : ""}`} />
      {compact ? null : m.label}
    </button>
  );
}
