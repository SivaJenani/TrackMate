"use client";

import { Check, DateChips, QuickAdd, RemoveButton, Title } from "./shared";
import { clockLabel, type PlanData, type PlanHandlers, type PlanRow } from "./types";

// Option 3 - Agenda: the day grouped into Morning / Afternoon / Evening with the
// times on the right, Anytime at the end, and a slim glance rail beside it.
export default function OptionAgenda({ data, h }: { data: PlanData; h: PlanHandlers }) {
  const pct = data.total ? Math.round((data.done / data.total) * 100) : 0;
  const group = (from: number, to: number) => data.timed.filter((r) => {
    const hour = Number(r.start.slice(0, 2));
    return hour >= from && hour < to;
  });
  const groups: { label: string; rows: PlanRow[] }[] = [
    { label: "Morning", rows: group(0, 12) },
    { label: "Afternoon", rows: group(12, 17) },
    { label: "Evening", rows: group(17, 24) },
  ].filter((g) => g.rows.length > 0);

  const line = (r: PlanRow) => (
    <li key={r.id} className="flex items-center gap-2.5 px-3.5 py-[9px] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_3%,transparent)]">
      <Check row={r} onToggle={h.onToggle} />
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
        </div>
      </div>
      <span className="shrink-0 text-right text-[11.5px] font-semibold leading-4 tabular-nums text-[var(--text-soft)]">
        {r.start ? (r.end ? `${clockLabel(r.start)} – ${clockLabel(r.end)}` : clockLabel(r.start)) : ""}
      </span>
      <RemoveButton row={r} onRemove={h.onRemove} />
    </li>
  );

  return (
    <div className="mx-auto w-full max-w-4xl">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-7 tracking-[-0.01em] text-[var(--text-strong)]">Tasks</h1>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="text-[11.5px] leading-4 text-[var(--text-muted-3)]">{data.dateLabel}</span>
            <span className="text-[var(--text-faint)]">·</span>
            <DateChips data={data} onPickDate={h.onPickDate} />
          </div>
        </div>
        <p className="shrink-0 text-[11.5px] leading-4 text-[var(--text-muted-3)]">
          <span className="font-semibold text-[var(--accent)]">{pct}%</span> · {data.done} of {data.total} done
        </p>
      </header>

      <div className="mt-3 grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_204px] lg:items-start">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_6%,transparent)] bg-[var(--surface-2)]">
          <QuickAdd onAdd={h.onAdd} dense />

          {groups.map((g, i) => (
            <div key={g.label} className={i === 0 ? "" : "border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)]"}>
              <div className="flex items-baseline justify-between px-3.5 pb-0.5 pt-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">{g.label}</p>
                <span className="text-[10px] tabular-nums text-[var(--text-faint-2)]">{g.rows.length}</span>
              </div>
              <ul className="divide-y divide-[color-mix(in_srgb,var(--line)_4%,transparent)]">{g.rows.map(line)}</ul>
            </div>
          ))}

          <div className="border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)]">
            <div className="flex items-baseline justify-between px-3.5 pb-0.5 pt-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">Anytime</p>
              <span className="text-[10px] tabular-nums text-[var(--text-faint-2)]">{data.anytime.length}</span>
            </div>
            {data.anytime.length === 0 ? (
              <p className="px-3.5 pb-2.5 text-[11px] leading-4 text-[var(--text-faint-2)]">Nothing without a time.</p>
            ) : (
              <ul className="divide-y divide-[color-mix(in_srgb,var(--line)_4%,transparent)]">{data.anytime.map(line)}</ul>
            )}
          </div>

          <div className="border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] px-3.5 py-1.5 text-[11px] leading-4 text-[var(--text-faint-2)]">
            {data.left} left {data.isToday ? "today" : `on ${data.dateLabel}`}
          </div>
        </section>

        <aside className="min-w-0 overflow-hidden rounded-2xl border border-[color-mix(in_srgb,var(--line)_6%,transparent)] bg-[var(--surface)]">
          <div className="px-3 pb-2.5 pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">{data.isToday ? "Today" : data.shortLabel} at a glance</p>
            <dl className="mt-1.5 space-y-1">
              {[
                { l: "Done", v: `${data.done} of ${data.total}`, c: "text-[var(--accent)]" },
                { l: "Left", v: `${data.left}`, c: "text-[var(--text-strong)]" },
                { l: "Overdue", v: `${data.overdue}`, c: data.overdue ? "text-[var(--err-text)]" : "text-[var(--text-strong)]" },
                { l: "Habits", v: `${data.habitsDone} of ${data.habitsTotal}`, c: "text-[var(--text-soft)]" },
              ].map((s) => (
                <div key={s.l} className="flex items-baseline justify-between gap-2">
                  <dt className="text-[11px] leading-4 text-[var(--text-muted-3)]">{s.l}</dt>
                  <dd className={`text-[11px] font-semibold leading-4 ${s.c}`}>{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>
          {data.later.length > 0 && (
            <div className="border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] px-3 pb-3 pt-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-dim)]">Later · {data.later.length}</p>
              <ul className="mt-1 space-y-1">
                {data.later.slice(0, 3).map((t) => (
                  <li key={t.id} className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 truncate text-[11px] leading-4 text-[var(--text-4)]">{t.title}</span>
                    <span className="shrink-0 text-[10px] leading-4 text-[var(--text-dim)]">{t.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
