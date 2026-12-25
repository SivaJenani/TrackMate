"use client";

import { Check, DateChips, QuickAdd, RemoveButton, RowIcon, RowMeta, Title } from "./shared";
import type { PlanData, PlanHandlers, PlanRow } from "./types";

// Option 1 - Timeline: a time rail down the left, task blocks beside their hour,
// untimed rows in a compact strip underneath. One column, no side panel.
export default function OptionTimeline({ data, h }: { data: PlanData; h: PlanHandlers }) {
  const pct = data.total ? Math.round((data.done / data.total) * 100) : 0;
  const hours: [string, PlanRow[]][] = [];
  for (const row of data.timed) {
    const hour = `${row.start.slice(0, 2)}:00`;
    const bucket = hours.find(([hh]) => hh === hour);
    if (bucket) bucket[1].push(row);
    else hours.push([hour, [row]]);
  }
  hours.sort((a, b) => (a[0] < b[0] ? -1 : 1));

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-7 tracking-[-0.01em] text-[var(--text-strong)]">Tasks</h1>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-[11.5px] leading-4 text-[var(--text-muted-3)]">{data.dateLabel}</span>
            <span className="text-[var(--text-faint)]">·</span>
            <DateChips data={data} onPickDate={h.onPickDate} />
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11.5px] leading-4 text-[var(--text-muted-3)]">
            <span className="font-semibold text-[var(--accent)]">{pct}%</span> · {data.done} of {data.total} done
          </p>
          <p className="text-[10.5px] leading-4 text-[var(--text-dim)]">{data.left} left · {data.overdue} overdue</p>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_6%,transparent)] bg-[var(--surface-2)]">
        <QuickAdd onAdd={h.onAdd} />

        <div className="px-3 py-2">
          {hours.length === 0 ? (
            <p className="px-1 py-8 text-center text-[12px] leading-5 text-[var(--text-dim)]">No times set for this day yet.</p>
          ) : (
            hours.map(([hour, rows]) => (
              <div key={hour} className="flex gap-2.5">
                <div className="w-11 shrink-0 pt-2.5 text-right text-[11px] leading-4 tabular-nums text-[var(--text-soft)]">
                  {hour}
                </div>
                <div className="relative min-w-0 flex-1 border-l border-[color-mix(in_srgb,var(--line)_16%,transparent)] py-1 pl-3">
                  <span className="absolute -left-[3px] top-[15px] h-1.5 w-1.5 rounded-full bg-[color-mix(in_srgb,var(--accent)_75%,transparent)]" aria-hidden="true" />
                  {rows.map((row) => (
                    <div key={row.id} className="flex items-start gap-2.5 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-[color-mix(in_srgb,var(--line)_3%,transparent)]">
                      <Check row={row} onToggle={h.onToggle} />
                      <RowIcon row={row} />
                      <div className="min-w-0 flex-1">
                        <Title row={row} onEdit={h.onEdit} />
                        <RowMeta row={row} />
                      </div>
                      <RemoveButton row={row} onRemove={h.onRemove} className="mt-0.5" />
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">Anytime · {data.anytime.length}</p>
          {data.anytime.length === 0 ? (
            <p className="mt-1 text-[11px] leading-4 text-[var(--text-faint-2)]">Nothing without a time.</p>
          ) : (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {data.anytime.map((row) => (
                <li key={row.id} className="flex max-w-full items-center gap-1.5 rounded-lg border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface)] px-2 py-1">
                  <Check row={row} onToggle={h.onToggle} small />
                  <RowIcon row={row} small />
                  <button onClick={() => h.onEdit(row)} className={`max-w-[150px] truncate text-[12px] leading-4 ${row.done ? "text-[var(--text-dim)] line-through" : "text-[var(--text-soft)]"}`}>
                    {row.title}
                  </button>
                  {row.dueLabel && <span className={`shrink-0 text-[10px] leading-4 ${row.dueTone === "danger" ? "text-[var(--err-text)]" : row.dueTone === "accent" ? "text-[var(--accent)]" : "text-[var(--text-dim)]"}`}>{row.dueLabel}</span>}
                  <RemoveButton row={row} onRemove={h.onRemove} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] px-3 py-1.5 text-[11px] leading-4 text-[var(--text-faint-2)]">
          {data.left} left {data.isToday ? "today" : `on ${data.dateLabel}`}
        </div>
      </section>
    </div>
  );
}
