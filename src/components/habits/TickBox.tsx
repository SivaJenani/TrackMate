"use client";

/**
 * Habit tick control for the day list.
 * Done: a mint brush check with no box. The path is filled, not stroked, so the
 * weight varies the way a brush stroke does: thin at the start, heaviest through
 * the elbow, tapering to a point at the end.
 * Not done: the existing faint square, unchanged.
 */
const TICK_MINT = "#34D399";
const TICK_PATH = "M 2.48 12.18 L 3.07 13.01 L 3.66 13.85 L 4.24 14.70 L 4.81 15.55 L 5.38 16.40 L 5.96 17.26 L 6.19 17.64 L 6.45 18.00 L 6.73 18.34 L 7.04 18.65 L 7.39 18.93 L 7.78 19.17 L 8.22 19.36 L 8.69 19.39 L 9.17 19.36 L 9.63 19.27 L 10.07 19.11 L 10.48 18.90 L 10.85 18.64 L 11.20 18.34 L 11.54 18.02 L 11.88 17.61 L 12.25 17.09 L 12.58 16.61 L 12.91 16.14 L 13.25 15.67 L 13.59 15.20 L 13.93 14.72 L 14.27 14.25 L 14.62 13.78 L 14.97 13.30 L 15.32 12.83 L 15.68 12.35 L 16.03 11.88 L 16.39 11.40 L 16.75 10.92 L 17.12 10.44 L 17.48 9.96 L 17.85 9.47 L 18.22 8.99 L 18.59 8.50 L 18.96 8.01 L 19.34 7.52 L 19.71 7.02 L 20.09 6.53 L 20.47 6.03 L 20.85 5.52 L 21.23 5.02 L 21.37 4.79 L 21.39 4.52 L 21.30 4.27 L 21.11 4.09 L 20.86 4.00 L 20.59 4.04 L 20.37 4.18 L 19.87 4.59 L 19.38 5.00 L 18.90 5.41 L 18.43 5.83 L 17.96 6.26 L 17.50 6.69 L 17.04 7.12 L 16.59 7.55 L 16.15 7.99 L 15.72 8.44 L 15.29 8.88 L 14.87 9.33 L 14.45 9.79 L 14.04 10.24 L 13.63 10.70 L 13.24 11.17 L 12.84 11.63 L 12.46 12.10 L 12.08 12.57 L 11.70 13.04 L 11.33 13.51 L 10.97 13.99 L 10.61 14.47 L 10.25 14.95 L 9.90 15.43 L 9.60 15.86 L 9.44 16.03 L 9.26 16.20 L 9.11 16.33 L 8.98 16.41 L 8.89 16.46 L 8.83 16.48 L 8.80 16.49 L 8.78 16.49 L 8.77 16.47 L 8.71 16.52 L 8.62 16.55 L 8.48 16.54 L 8.31 16.48 L 8.11 16.37 L 7.89 16.21 L 7.65 15.99 L 7.01 15.20 L 6.37 14.40 L 5.73 13.60 L 5.10 12.79 L 4.47 11.99 L 3.85 11.17 Z";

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
