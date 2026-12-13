"use client";

/**
 * Habit tick for the day list: the shape from the pin she sent, traced from the
 * artwork itself (boundary traced, smoothed, simplified), not redrawn by eye.
 * Filled silhouette, no glow. One colour constant, so the two colour options
 * differ by nothing else.
 */
const TICK_COLOR = "#34D399";
const TICK_PATH = "M 20.47 3.29 L 20.68 3.31 L 21.19 3.86 L 21.20 3.96 L 19.90 4.97 L 18.07 6.64 L 17.35 7.36 L 16.29 8.62 L 16.14 8.69 L 15.28 9.81 L 15.02 10.03 L 12.17 14.04 L 12.12 14.26 L 10.67 16.54 L 10.58 16.83 L 10.09 17.58 L 9.46 18.83 L 8.70 19.26 L 6.92 20.62 L 6.69 20.65 L 6.33 19.34 L 6.13 18.95 L 6.00 18.46 L 5.16 16.74 L 3.98 14.98 L 3.82 14.90 L 3.69 14.69 L 2.77 13.85 L 2.77 13.69 L 3.67 12.79 L 4.34 12.42 L 4.77 12.33 L 5.62 12.42 L 6.14 12.77 L 6.95 13.70 L 7.88 15.95 L 7.96 15.99 L 8.80 14.70 L 10.40 12.56 L 10.39 12.48 L 11.68 10.90 L 13.47 8.98 L 15.48 7.02 L 17.82 5.02 L 18.01 4.95 L 18.45 4.55 L 20.17 3.42 L 20.47 3.29 Z";

export function TickBox({ logged }: { logged: boolean }) {
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center">
      {logged ? (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d={TICK_PATH} fill={TICK_COLOR} />
        </svg>
      ) : (
        <span className="h-5 w-5 rounded-[5px] border border-[color-mix(in_srgb,var(--line)_20%,transparent)]" />
      )}
    </span>
  );
}
