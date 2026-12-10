"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { getHabitIcon } from "@/lib/habit-icons";
import { format, isToday as dateIsToday } from "date-fns";
import type { Habit } from "@/types";

interface Props {
  habits: Habit[];
  weekDays: Date[];
  isLogged: (habitId: string, date: Date) => boolean;
  isFuture: (date: Date) => boolean;
  onToggle: (habitId: string, date: Date) => void;
}

/**
 * Weekly view - day cards.
 * Desktop: seven cards summarise the week; clicking a card selects that day.
 * Mobile: a seven-cell day switcher picks the day.
 * Both: the selected day's full tickable list sits underneath, today by default.
 */
export function WeekDayCards({ habits, weekDays, isLogged, isFuture, onToggle }: Props) {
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
          <h3 className="text-base font-semibold text-[#f0f2e9]">Week of {format(weekDays[0], "MMM d")}</h3>
          <p className="mt-0.5 text-xs text-[#86969c]">What you actually did, day by day</p>
        </div>
        <p className="text-sm font-semibold text-[#36d2ff]">{totalChecks}<span className="font-normal text-[#5f6f76]"> checks</span></p>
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
              className={`flex min-h-[186px] min-w-0 flex-col rounded-xl border p-2.5 text-left transition-colors ${active ? "border-[#36d2ff]/60 bg-[#36d2ff]/[0.08]" : "border-white/[0.07] bg-[#0F1424] hover:border-white/20"} ${future ? "opacity-45" : ""}`}
            >
              <div className="flex items-baseline justify-between">
                <span className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${today || active ? "text-[#36d2ff]" : "text-[#7d8e94]"}`}>{format(d, "EEE")}</span>
                <span className="text-[10px] text-[#5f6f76]">{format(d, "d")}</span>
              </div>
              <p className="mt-1 flex items-baseline gap-0.5">
                <span className={`text-xl font-bold leading-6 ${today || active ? "text-[#36d2ff]" : "text-[#ecf0e5]"}`}>{done.length}</span>
                <span className="text-[11px] text-[#5f6f76]">/{habits.length}</span>
              </p>
              <ul className="mt-2 space-y-1.5">
                {done.slice(0, 4).map((h) => {
                  const Ic = getHabitIcon(h);
                  return (
                    <li key={h.id} className="flex min-w-0 items-start gap-1.5">
                      <Ic className="mt-0.5 h-3 w-3 shrink-0" style={{ color: h.color || "#36d2ff" }} strokeWidth={2} />
                      <span className="line-clamp-2 min-w-0 break-words text-[10.5px] leading-[1.25] text-[#c3ccc9]">{h.name}</span>
                    </li>
                  );
                })}
              </ul>
              {done.length > 4 && <p className="mt-1.5 text-[10px] text-[#5f6f76]">+{done.length - 4} more</p>}
              {done.length === 0 && <p className="mt-1 text-[11px] text-[#5f6f76]">{future ? "—" : "No ticks"}</p>}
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
              className={`rounded-lg border py-1.5 text-center transition-colors ${active ? "border-[#36d2ff] bg-[#36d2ff]/10" : "border-white/[0.08] bg-[#0F1424]"}`}
            >
              <span className={`block text-[9px] font-semibold uppercase ${today ? "text-[#36d2ff]" : "text-[#7d8e94]"}`}>{format(d, "EEEEE")}</span>
              <span className="block text-[12px] font-semibold text-[#ecf0e5]">{format(d, "d")}</span>
              <span className={`block text-[10px] ${count > 0 ? "text-[#36d2ff]" : "text-[#5f6f76]"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Selected day: full tickable list (desktop and mobile) */}
      <div className="mt-3 rounded-xl border border-white/[0.07] bg-[#0F1424] px-3 py-1">
        <div className="flex items-center justify-between border-b border-white/[0.06] py-2.5">
          <p className="text-sm font-semibold text-[#f0f2e9]">{format(day, "EEEE, MMM d")}</p>
          <p className="text-xs font-semibold text-[#36d2ff]">{dayDone}/{habits.length}</p>
        </div>
        <ul className="divide-y divide-white/[0.05]">
          {habits.map((h) => {
            const Ic = getHabitIcon(h);
            const logged = isLogged(h.id, day);
            return (
              <li key={h.id}>
                <button
                  type="button"
                  disabled={dayFuture}
                  onClick={() => onToggle(h.id, day)}
                  className={`flex w-full items-center gap-2.5 py-2.5 text-left ${dayFuture ? "opacity-40" : ""}`}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${logged ? "border-transparent bg-[#0aa5c9] text-white" : "border-white/25"}`}>
                    {logged && <Check className="h-3.5 w-3.5" strokeWidth={3.5} />}
                  </span>
                  <Ic className="h-4 w-4 shrink-0" style={{ color: h.color || "#36d2ff" }} strokeWidth={1.75} />
                  <span className={`min-w-0 truncate text-sm ${logged ? "text-[#f0f2e9]" : "text-[#9baab0]"}`}>{h.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
