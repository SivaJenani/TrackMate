"use client";

/**
 * Habit tick control for the day list.
 * Done: a mint brush check with no box. The path is filled, not stroked, so the
 * weight varies the way a brush stroke does: thin at the start, heaviest through
 * the elbow, tapering to a point at the end.
 * Not done: the existing faint square, unchanged.
 */
const TICK_MINT = "#34D399";
const TICK_PATH = "M 2.81 12.56 L 3.19 13.07 L 3.56 13.58 L 3.92 14.10 L 4.27 14.61 L 4.62 15.12 L 4.96 15.63 L 5.30 16.14 L 5.64 16.64 L 5.97 17.15 L 6.30 17.64 L 6.63 18.14 L 6.96 18.63 L 7.28 19.12 L 7.61 19.60 L 7.93 20.09 L 9.87 20.97 L 11.16 19.64 L 11.49 19.01 L 11.82 18.38 L 12.16 17.75 L 12.50 17.12 L 12.85 16.50 L 13.20 15.88 L 13.55 15.26 L 13.91 14.65 L 14.27 14.03 L 14.64 13.42 L 15.01 12.81 L 15.38 12.20 L 15.76 11.60 L 16.15 11.00 L 16.54 10.40 L 16.93 9.81 L 17.33 9.22 L 17.74 8.63 L 18.14 8.04 L 18.56 7.46 L 18.98 6.88 L 19.40 6.31 L 19.84 5.74 L 20.28 5.18 L 20.73 4.63 L 20.67 4.57 L 20.19 5.10 L 19.70 5.62 L 19.20 6.14 L 18.71 6.66 L 18.22 7.18 L 17.72 7.69 L 17.23 8.21 L 16.73 8.73 L 16.24 9.25 L 15.74 9.77 L 15.25 10.30 L 14.76 10.82 L 14.27 11.35 L 13.77 11.87 L 13.28 12.40 L 12.80 12.93 L 12.31 13.46 L 11.82 13.99 L 11.33 14.53 L 10.85 15.07 L 10.36 15.60 L 9.88 16.15 L 9.40 16.69 L 8.92 17.23 L 8.44 17.78 L 8.93 17.63 L 10.07 17.78 L 9.59 17.51 L 9.12 17.23 L 8.64 16.93 L 8.17 16.62 L 7.70 16.30 L 7.23 15.96 L 6.76 15.61 L 6.30 15.24 L 5.84 14.86 L 5.38 14.46 L 4.93 14.05 L 4.48 13.62 L 4.04 13.18 L 3.61 12.72 L 3.19 12.24 Z";

export function TickBox({ logged }: { logged: boolean }) {
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center">
      {logged ? (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d={TICK_PATH} fill={TICK_MINT} />
        </svg>
      ) : (
        <span className="h-5 w-5 rounded-[5px] border border-white/20" />
      )}
    </span>
  );
}
