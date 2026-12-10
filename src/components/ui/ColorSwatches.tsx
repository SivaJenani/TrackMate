"use client";

import clsx from "clsx";
import { taskColorOptions } from "@/lib/priority-color";

interface ColorSwatchesProps {
  label?: string;
  value: string | null;
  onChange: (value: string | null) => void;
}

export default function ColorSwatches({ label = "Colour", value, onChange }: ColorSwatchesProps) {
  return (
    <div className="w-full">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-pressed={!value}
          className={clsx(
            "rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors",
            !value
              ? "border-[#36d2ff]/50 bg-[#36d2ff]/10 text-[#36d2ff]"
              : "border-white/10 text-[#7d8e94] hover:border-[#36d2ff]/40 hover:text-[#36d2ff]"
          )}
        >
          Default
        </button>
        {taskColorOptions.map((c) => {
          const on = !!value && value.toLowerCase() === c.value.toLowerCase();
          return (
            <button
              key={c.value}
              type="button"
              onClick={() => onChange(c.value)}
              aria-label={c.label}
              aria-pressed={on}
              title={c.label}
              className={clsx(
                "h-6 w-6 rounded-full border-2 transition-transform",
                on ? "scale-110 border-white" : "border-transparent hover:scale-105"
              )}
              style={{ backgroundColor: c.value }}
            />
          );
        })}
      </div>
    </div>
  );
}
