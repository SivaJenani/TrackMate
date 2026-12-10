// Milestones keep the order she put them in. Nothing here sorts by status,
// completion, name or date: the list is a user order, not a computed one.
//
// `position` is the stored order (an integer column on milestones). Until that
// column exists we fall back to creation order, which is still stable and never
// reshuffles when a milestone is ticked or renamed.

export interface OrderableMilestone {
  id: string;
  created_at?: string | null;
  position?: number | null;
}

export function sortMilestones<T extends OrderableMilestone>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => {
    const pa = typeof a.position === "number" ? a.position : null;
    const pb = typeof b.position === "number" ? b.position : null;
    if (pa !== null && pb !== null && pa !== pb) return pa - pb;
    if (pa !== null && pb === null) return -1;
    if (pa === null && pb !== null) return 1;

    const ca = a.created_at ?? "";
    const cb = b.created_at ?? "";
    if (ca !== cb) return ca < cb ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

// True once the database has the order column, so the page can offer reordering.
export function hasStoredOrder(list: readonly OrderableMilestone[]): boolean {
  return list.some((m) => typeof m.position === "number");
}
