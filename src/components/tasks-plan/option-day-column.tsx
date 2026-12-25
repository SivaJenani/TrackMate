"use client";

import { Check, DateChips, QuickAdd, RemoveButton, TimePill, Title } from "./shared";
import type { PlanData, PlanHandlers, PlanRow } from "./types";

// Option 2 - Day column: the day as one column card with a progress strip and a
// compact stat row in its header, each row led by its time chip.
export default function OptionDayColumn({ data, h }: { data: PlanData; h: PlanHandlers }) {
  const pct = data.total ? Math.round((data.done / data.total) * 100) : 0;
  const row = (r: PlanRow) => (
    <li key={r.id} className="flex items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-[color-mix(in_srgb,var(--line)_3%,transparent)]">
      <Check row={r} onToggle={h.onToggle} />
      {r.start ? <TimePill row={r} /> : null}
      <div className="min-w-0 flex-1">
        <Title row={r} onEdit={h.onEdit} />
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] leading-4 [&>*+*]:before:mr-1.5 [&>*+*]:before:text-[var(--text-faint)] [&>*+*]:before:content-['·']">
          {r.dueLabel && <span className={r.dueTone === "danger" ? "font-semibold text-[var(--err-text)]" : r.dueTone === "accent" ? "text-[var(--accent)]" : "text-[var(--text-muted-3)]"}>{r.dueLabel}</span>}
          {r.kind === "habit" && (
            <span className="inline-flex items-center gap-1 text-[var(--text-muted-3)]">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: r.habitColor || "var(--accent)" }} />
              Habit
            </span>
          )}
          {!r.dueLabel && r.kind === "task" && <span className="text-[var(--text-dim)]">No deadline</span>}
        </div>
      </div>
      <RemoveButton row={r} onRemove={h.onRemove} />
    </li>
  );

  return (
    <div className="mx-auto w-full max-w-2xl">
      <section className="overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_6%,transparent)] bg-[var(--surface-2)]">
        <header className="px-3.5 pb-2.5 pt-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">Day planner</p>
              <h1 className="mt-0.5 text-[17px] font-bold leading-6 tracking-[-0.01em] text-[var(--text-strong)]">{data.dateLabel}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <DateChips data={data} onPickDate={h.onPickDate} />
            </div>
          </div>
          <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--line)_6%,transparent)]">
            <div className="h-full rounded-full bg-[color-mix(in_srgb,var(--accent)_60%,transparent)] transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
          <dl className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[11px] leading-4">
            {[
              { l: "Done", v: `${data.done} of ${data.total}`, c: "text-[var(--accent)]" },
              { l: "Left", v: `${data.left}`, c: "text-[var(--text-strong)]" },
              { l: "Overdue", v: `${data.overdue}`, c: data.overdue ? "text-[var(--err-text)]" : "text-[var(--text-strong)]" },
              { l: "Habits", v: `${data.habitsDone} of ${data.habitsTotal}`, c: "text-[var(--text-soft)]" },
            ].map((s) => (
              <div key={s.l} className="flex items-baseline gap-1">
                <dt className="text-[var(--text-muted-3)]">{s.l}</dt>
                <dd className={`font-semibold ${s.c}`}>{s.v}</dd>
              </div>
            ))}
          </dl>
        </header>

        <QuickAdd onAdd={h.onAdd} dense />

        <ul className="divide-y divide-[color-mix(in_srgb,var(--line)_5%,transparent)]">
          {data.timed.map(row)}
        </ul>

        <div className="border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] px-3 pb-1 pt-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">Anytime · {data.anytime.length}</p>
        </div>
        <ul className="divide-y divide-[color-mix(in_srgb,var(--line)_5%,transparent)]">
          {data.anytime.map(row)}
        </ul>

        <div className="border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] px-3.5 py-1.5 text-[11px] leading-4 text-[var(--text-faint-2)]">
          {data.left} left {data.isToday ? "today" : `on ${data.dateLabel}`}
        </div>
      </section>
    </div>
  );
}
