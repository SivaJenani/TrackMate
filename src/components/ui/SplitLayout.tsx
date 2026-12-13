"use client";

import type { ComponentType, ReactNode } from "react";

export interface SplitItem { id: string; label: string; desc?: string; icon: ComponentType<{ className?: string }>; }

/** Section rail on the left (desktop) / pill tabs on top (mobile), content on the right. */
export function SplitLayout({ title, subtitle, items, active, onChange, children }: {
  title: string; subtitle: string; items: SplitItem[]; active: string; onChange: (id: string) => void; children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <h2 className="text-2xl font-bold text-[var(--text)]">{title}</h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>
      <div className="mt-5 grid gap-5 md:grid-cols-[230px_minmax(0,1fr)]">
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-1 md:self-start md:overflow-visible md:px-0 md:rounded-2xl md:border md:border-[color-mix(in_srgb,var(--line)_8%,transparent)] md:bg-[var(--surface)] md:p-2">
          {items.map(({ id, label, desc, icon: Icon }) => {
            const on = id === active;
            return (
              <button
                key={id}
                onClick={() => onChange(id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-full border px-3.5 py-2 text-left text-sm font-medium transition-colors md:w-full md:rounded-xl md:border-0 md:px-3 md:py-2.5 ${
                  on ? "border-[color-mix(in_srgb,var(--accent)_50%,transparent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[var(--accent)]" : "border-[color-mix(in_srgb,var(--line)_10%,transparent)] text-[var(--text-muted)] hover:text-[var(--text)] md:hover:bg-[color-mix(in_srgb,var(--line)_4%,transparent)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block">{label}</span>
                  {desc && <span className="hidden text-xs font-normal text-[var(--text-dim-2)] md:block">{desc}</span>}
                </span>
              </button>
            );
          })}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
