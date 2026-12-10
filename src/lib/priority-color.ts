// One priority mapping for the whole app, so a task reads the same on the
// Calendar and in the Tasks list. Tints of the existing dark surfaces, no glow.
export const priorityAccent: Record<string, string> = {
  high: "#ff9d7a", // warm coral
  medium: "#f2c14e", // amber
  low: "#7fb4ff", // blue
};

export const overdueAccent = "#ef6f6f"; // always red, whatever the priority
export const doneAccent = "#5d6c71";

type AccentInput = { status?: string | null; priority?: string | null };

export function taskAccent(t: AccentInput, overdue = false): string {
  if (t.status === "completed") return doneAccent;
  if (overdue) return overdueAccent;
  const p = (t.priority || "medium").toLowerCase();
  return priorityAccent[p] || priorityAccent.medium;
}

// Chip surface for the calendar: a faint tint of the same accent.
export function taskChipTint(accent: string) {
  return { backgroundColor: `${accent}12`, borderColor: `${accent}3d` };
}
