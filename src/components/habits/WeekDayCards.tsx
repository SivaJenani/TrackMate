"use client";

import { useState } from "react";
import { TickBox } from "./TickBox";
import { EditButton } from "@/components/ui/EditButton";
import { getHabitIcon } from "@/lib/habit-icons";
import { format, isToday as dateIsToday } from "date-fns";
import type { Habit } from "@/types";

interface Props {
  habits: Habit[];
  weekDays: Date[];
  isLogged: (habitId: string, date: Date) => boolean;
  isFuture: (date: Date) => boolean;
  onToggle: (habitId: string, date: Date) => void;
  onEdit: (habit: Habit) => void;
}

/**
 * Weekly view - day cards.
 * Desktop: seven cards summarise the week; clicking a card selects that day.
 * Mobile: a seven-cell day switcher picks the day.
 * Both: the selected day's full tickable list sits underneath, today by default.
 */
export function WeekDayCards({ habits, weekDays, isLogged, isFuture, onToggle, onEdit }: Props) {
  const todayIndex = weekDays.findIndex((d) => dateIsToday(d));
  const [selected, setSelected] = useState(todayIndex >= 0 ? todayIndex : 0);
  const totalChecks = weekDays.reduce((sum, d) => sum + habits.filter((h) => isLogged(h.id, d)).length, 0);
  const day = weekDays[selected];
  const dayFuture = isFuture(day);
  const dayDone = habits.filter((h) => isLogged(h.id, day)).length;

  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-strong)]">Week of {format(weekDays[0], "MMM d")}</h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted-2)]">What you actually did, day by day</p>
        </div>
        <p className="text-sm font-semibold text-[var(--accent)]">{totalChecks}<span className="font-normal text-[var(--text-dim)]"> checks</span></p>
      </div>

      {/* Desktop: seven day cards, each one selects that day */}
      <div className="hidden gap-2.5 sm:grid sm:grid-cols-7">
        {weekDays.map((d, i) => {
          const done = habits.filter((h) => isLogged(h.id, d));
          const today = dateIsToday(d);
          const future = isFuture(d);
          const active = i === selected;
          return (
            <button
              key={d.toISOString()}
              type="button"
              onClick={() => setSelected(i)}
              aria-pressed={active}
              aria-label={`${format(d, "EEEE d")}, ${done.length} of ${habits.length} done${active ? ", showing below" : ""}`}
              className={`flex min-h-[186px] min-w-0 flex-col rounded-xl border p-2.5 text-left transition-colors ${active ? "border-[color-mix(in_srgb,var(--accent)_60%,transparent)] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]" : "border-[color-mix(in_srgb,var(--line)_7%,transparent)] bg-[var(--surface-2)] hover:border-[color-mix(in_srgb,var(--line)_20%,transparent)]"} ${future ? "opacity-45" : ""}`}
            >
              <div className="flex items-baseline justify-between">
                <span className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${today || active ? "text-[var(--accent)]" : "text-[var(--text-muted-3)]"}`}>{format(d, "EEE")}</span>
                <span className="text-[10px] text-[var(--text-dim)]">{format(d, "d")}</span>
              </div>
              <p className="mt-1 flex items-baseline gap-0.5">
                <span className={`text-xl font-bold leading-6 ${today || active ? "text-[var(--accent)]" : "text-[var(--text)]"}`}>{done.length}</span>
                <span className="text-[11px] text-[var(--text-dim)]">/{habits.length}</span>
              </p>
              <ul className="mt-2 space-y-1.5">
                {done.slice(0, 4).map((h) => {
                  const Ic = getHabitIcon(h);
                  return (
                    <li key={h.id} className="flex min-w-0 items-start gap-1.5">
                      <Ic className="mt-0.5 h-3 w-3 shrink-0" style={{ color: h.color || "#36d2ff" }} strokeWidth={2} />
                      <span className="line-clamp-2 min-w-0 break-words text-[10.5px] leading-[1.25] text-[var(--text-soft)]">{h.name}</span>
                    </li>
                  );
                })}
              </ul>
              {done.length > 4 && <p className="mt-1.5 text-[10px] text-[var(--text-dim)]">+{done.length - 4} more</p>}
              {done.length === 0 && <p className="mt-1 text-[11px] text-[var(--text-dim)]">{future ? "—" : "No ticks"}</p>}
            </button>
          );
        })}
      </div>

      {/* Mobile: day switcher */}
      <div className="grid grid-cols-7 gap-1.5 sm:hidden">
        {weekDays.map((d, i) => {
          const count = habits.filter((h) => isLogged(h.id, d)).length;
          const active = i === selected;
          const today = dateIsToday(d);
          return (
            <button
              key={d.toISOString()}
              type="button"
              onClick={() => setSelected(i)}
              aria-pressed={active}
              className={`rounded-lg border py-1.5 text-center transition-colors ${active ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]" : "border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface-2)]"}`}
            >
              <span className={`block text-[9px] font-semibold uppercase ${today ? "text-[var(--accent)]" : "text-[var(--text-muted-3)]"}`}>{format(d, "EEEEE")}</span>
              <span className="block text-[12px] font-semibold text-[var(--text)]">{format(d, "d")}</span>
              <span className={`block text-[10px] ${count > 0 ? "text-[var(--accent)]" : "text-[var(--text-dim)]"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Selected day: full tickable list (desktop and mobile) */}
      <div className="mt-3 rounded-xl border border-[color-mix(in_srgb,var(--line)_7%,transparent)] bg-[var(--surface-2)] px-3 py-1">
        <div className="flex items-center justify-between border-b border-[color-mix(in_srgb,var(--line)_6%,transparent)] py-2.5">
          <p className="text-sm font-semibold text-[var(--text-strong)]">{format(day, "EEEE, MMM d")}</p>
          <p className="text-xs font-semibold text-[var(--accent)]">{dayDone}/{habits.length}</p>
        </div>
        <ul className="divide-y divide-[color-mix(in_srgb,var(--line)_5%,transparent)]">
          {habits.map((h) => {
            const Ic = getHabitIcon(h);
            const logged = isLogged(h.id, day);
            return (
              <li key={h.id} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={dayFuture}
                  onClick={() => onToggle(h.id, day)}
                  className={`flex min-w-0 flex-1 items-center gap-2.5 py-2.5 text-left ${dayFuture ? "opacity-40" : ""}`}
                >
                  <TickBox logged={logged} />
                  <Ic className="h-4 w-4 shrink-0" style={{ color: h.color || "#36d2ff" }} strokeWidth={1.75} />
                  <span className={`min-w-0 truncate text-sm ${logged ? "text-[var(--text-strong)]" : "text-[var(--text-4)]"}`}>{h.name}</span>
                </button>
                <EditButton kind="habit" name={h.name} onClick={() => onEdit(h)} />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
