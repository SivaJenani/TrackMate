"use client";

import type { ComponentType, ReactNode } from "react";

export interface SplitItem { id: string; label: string; desc?: string; icon: ComponentType<{ className?: string }>; }

/** Section rail on the left (desktop) / pill tabs on top (mobile), content on the right. */
export function SplitLayout({ title, subtitle, items, active, onChange, children }: {
  title: string; subtitle: string; items: SplitItem[]; active: string; onChange: (id: string) => void; children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <h2 className="text-2xl font-bold text-[#ecf0e5]">{title}</h2>
      <p className="mt-1 text-sm text-[#8fa0a6]">{subtitle}</p>
      <div className="mt-5 grid gap-5 md:grid-cols-[230px_minmax(0,1fr)]">
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-col md:gap-1 md:self-start md:overflow-visible md:px-0 md:rounded-2xl md:border md:border-white/[0.08] md:bg-[#0b1020] md:p-2">
          {items.map(({ id, label, desc, icon: Icon }) => {
            const on = id === active;
            return (
              <button
                key={id}
                onClick={() => onChange(id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-full border px-3.5 py-2 text-left text-sm font-medium transition-colors md:w-full md:rounded-xl md:border-0 md:px-3 md:py-2.5 ${
                  on ? "border-[#36D2FF]/50 bg-[#36D2FF]/10 text-[#36D2FF]" : "border-white/10 text-[#8fa0a6] hover:text-[#ecf0e5] md:hover:bg-white/[0.04]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block">{label}</span>
                  {desc && <span className="hidden text-xs font-normal text-[#5d6c71] md:block">{desc}</span>}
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
