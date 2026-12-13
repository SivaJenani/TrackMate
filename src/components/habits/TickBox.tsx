"use client";

/**
 * Habit tick control for the day list.
 * Done: a single mint check with no box, curved tail, crisp at 20px.
 * Not done: the existing faint square, unchanged.
 */
const TICK_MINT = "#34D399";
const TICK_PATH = "M4 12.8c2.2 1 3.7 2.6 4.8 4.5C11 13.4 14.2 8 20.2 4.4";

export function TickBox({ logged }: { logged: boolean }) {
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center">
      {logged ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d={TICK_PATH} stroke={TICK_MINT} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <span className="h-5 w-5 rounded-[5px] border border-white/20" />
      )}
    </span>
  );
}
