"use client";

import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { getHabitIcon } from "@/lib/habit-icons";
import { compactRange, dueClass, type PlanData, type PlanHandlers, type PlanRow } from "./types";

export function Check({ row, onToggle, small = false }: { row: PlanRow; onToggle: (r: PlanRow) => void; small?: boolean }) {
  const size = small ? "h-4 w-4" : "h-[17px] w-[17px]";
  return (
    <button
      onClick={() => onToggle(row)}
      aria-label={row.done ? `Mark ${row.title} as not done` : `Complete ${row.title}`}
      className={`flex ${size} shrink-0 items-center justify-center rounded-[5px] border transition-colors ${row.done ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[color-mix(in_srgb,var(--line)_20%,transparent)] hover:border-[color-mix(in_srgb,var(--accent)_70%,transparent)]"}`}
    >
      {row.done && (
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.8c1.6 1.4 3.2 3.2 4.7 5.2 3-5.4 6.3-8.8 10.1-12.2" />
        </svg>
      )}
    </button>
  );
}

// A row's identity glyph: the habit's own chosen icon, or a plain task icon.
export function RowIcon({ row, small = false }: { row: PlanRow; small?: boolean }) {
  const size = small ? "h-3.5 w-3.5" : "h-4 w-4";
  if (row.kind === "habit") {
    const Ic = getHabitIcon({ name: row.title, icon: row.icon ?? null });
    return <Ic className={`${size} shrink-0`} style={{ color: row.habitColor || "var(--accent)" }} strokeWidth={2} aria-hidden="true" />;
  }
  return <ClipboardList className={`${size} shrink-0 text-[var(--text-4)]`} strokeWidth={1.7} aria-hidden="true" />;
}

export function DateChips({ data, onPickDate }: { data: PlanData; onPickDate: (v: string) => void }) {
  return (
    <>
      {[{ l: "Today", v: data.todayStr }, { l: "Tomorrow", v: data.tomorrowStr }].map((c) => {
        const on = data.planStr === c.v;
        return (
          <button
            key={c.l}
            type="button"
            onClick={() => onPickDate(c.v)}
            aria-pressed={on}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4 transition-colors ${on ? "border-[color-mix(in_srgb,var(--accent)_50%,transparent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]" : "border-[color-mix(in_srgb,var(--line)_10%,transparent)] text-[var(--text-muted-3)] hover:border-[color-mix(in_srgb,var(--accent)_40%,transparent)] hover:text-[var(--accent)]"}`}
          >
            {c.l}
          </button>
        );
      })}
      <label className="flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--line)_10%,transparent)] px-2 py-0.5">
        <svg viewBox="0 0 24 24" className="h-3 w-3 shrink-0 text-[var(--text-dim)]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4.2 6.6c4-.3 11.4-.3 15.6 0l.2 12.9c-5.2.4-10.5.3-15.8 0z M4.2 10.6h15.8 M8 4.2v3.6 M16 4.2v3.6" />
        </svg>
        <input
          type="date"
          value={data.planStr}
          onChange={(e) => { if (e.target.value) onPickDate(e.target.value); }}
          aria-label="Plan date"
          className="w-[106px] border-0 bg-transparent p-0 text-[11px] leading-4 text-[var(--text-soft)] focus:outline-none"
        />
      </label>
    </>
  );
}

export function QuickAdd({ onAdd, dense = false }: { onAdd: PlanHandlers["onAdd"]; dense?: boolean }) {
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const submit = () => {
    if (!title.trim()) return;
    onAdd(title.trim(), start, end);
    setTitle(""); setStart(""); setEnd("");
  };
  const pad = dense ? "px-2.5 py-1.5" : "px-3 py-2";
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); submit(); }}
      className="flex shrink-0 flex-col gap-2 border-b border-[color-mix(in_srgb,var(--line)_5%,transparent)] px-2.5 py-2 sm:flex-row sm:items-center"
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Add a task for this day"
        aria-label="Task name"
        className={`min-w-0 flex-1 rounded-lg border border-[color-mix(in_srgb,var(--line)_12%,transparent)] bg-[var(--bg)] ${pad} text-[13px] leading-5 text-[var(--text-strong)] placeholder-[var(--text-muted)] focus:border-[color-mix(in_srgb,var(--accent)_60%,transparent)] focus:outline-none`}
      />
      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
        <label className="flex items-center gap-1 rounded-lg border border-[color-mix(in_srgb,var(--line)_12%,transparent)] bg-[var(--bg)] px-2 py-1">
          <span className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-dim)]">Time</span>
          <input
            type="time"
            value={start}
            onChange={(e) => { setStart(e.target.value); if (!e.target.value) setEnd(""); }}
            aria-label="Start time"
            className="w-[70px] border-0 bg-transparent p-0 text-[11.5px] leading-4 text-[var(--text-strong)] focus:outline-none"
          />
          <span className="text-[var(--text-faint)]">–</span>
          <input
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            aria-label="End time"
            disabled={!start}
            className="w-[70px] border-0 bg-transparent p-0 text-[11.5px] leading-4 text-[var(--text-strong)] focus:outline-none disabled:opacity-40"
          />
        </label>
        <button type="submit" className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[11.5px] font-semibold leading-4 text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)]">
          Add
        </button>
      </div>
    </form>
  );
}

const META = "mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10.5px] leading-4 sm:text-[11px] [&>*+*]:before:mr-1 [&>*+*]:before:text-[var(--text-faint)] [&>*+*]:before:content-['·'] sm:[&>*+*]:before:mr-1.5";

export function RowMeta({ row }: { row: PlanRow }) {
  return (
    <div className={META}>
      <span className="font-semibold tabular-nums text-[var(--accent)]">{compactRange(row)}</span>
      {row.dueLabel && <span className={dueClass(row.dueTone)}>{row.dueLabel}</span>}
      {row.kind === "habit" && (
        <span className="inline-flex items-center gap-1 text-[var(--text-muted-3)]">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: row.habitColor || "var(--accent)" }} />
          Habit
        </span>
      )}
    </div>
  );
}

export function TimePill({ row }: { row: PlanRow }) {
  return (
    <span className="inline-flex min-w-[96px] shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] px-1.5 py-0.5 text-[11px] font-semibold leading-4 tabular-nums text-[var(--accent)]">
      {compactRange(row)}
    </span>
  );
}

export function RemoveButton({ row, onRemove, className = "" }: { row: PlanRow; onRemove: (r: PlanRow) => void; className?: string }) {
  return (
    <button
      onClick={() => onRemove(row)}
      aria-label={`Remove ${row.title} from this day`}
      className={`shrink-0 rounded-md p-1 text-[var(--text-faint)] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] hover:text-[var(--err-text)] ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  );
}

export function Title({ row, onEdit }: { row: PlanRow; onEdit: (r: PlanRow) => void }) {
  return (
    <button
      onClick={() => onEdit(row)}
      className={`block min-w-0 max-w-full truncate text-left text-[13px] font-medium leading-5 ${row.done ? "text-[var(--text-dim)] line-through" : "text-[var(--text-bright)] hover:text-[var(--text-white)]"}`}
    >
      {row.title}
    </button>
  );
}
