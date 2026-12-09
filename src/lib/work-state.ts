export type WorkState = "idle" | "in_progress" | "paused";

export interface WorkStateFields {
  work_state?: string | null;
  activity_at?: string | null;
  state_manual?: boolean | null;
}

// An auto-set "In progress" item becomes "Paused" after this long with no activity.
export const PAUSE_AFTER_MS = 30 * 60 * 1000;

export function effectiveState(item: WorkStateFields, now = Date.now()): WorkState {
  const s = (item.work_state as WorkState) || "idle";
  if (s === "in_progress" && !item.state_manual && item.activity_at && now - new Date(item.activity_at).getTime() > PAUSE_AFTER_MS) return "paused";
  return s === "paused" ? "paused" : s === "in_progress" ? "in_progress" : "idle";
}

// Clear activity signal (opened the link, clicked the title, tapped Start): auto mode, clears a manual override.
export function activityPatch() {
  return { work_state: "in_progress", activity_at: new Date().toISOString(), state_manual: false };
}

// Manual choice: wins until the next activity signal.
export function manualPatch(state: WorkState) {
  return { work_state: state, activity_at: new Date().toISOString(), state_manual: true };
}

// Chip click order: Not started -> In progress -> Paused -> Not started.
export function nextPatch(current: WorkState) {
  if (current === "idle") return activityPatch();
  if (current === "in_progress") return manualPatch("paused");
  return manualPatch("idle");
}
