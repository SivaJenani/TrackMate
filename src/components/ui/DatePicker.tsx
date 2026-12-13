"use client";

import { cn } from "@/lib/utils";
import { InputHTMLAttributes, forwardRef } from "react";

interface DatePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string;
  error?: string;
}

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  ({ label, error, className, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && (
          <label className="block text-sm font-medium text-[var(--text-2)]">{label}</label>
        )}
        <input
          ref={ref}
          type="date"
          className={cn(
            "w-full px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]",
            "text-[var(--text)] text-sm",
            "focus:outline-none focus:ring-2 focus:ring-[var(--accent-hover)] focus:border-[var(--accent-hover)]",
            "transition-all duration-200",
            error && "border-[var(--err-border)]0 focus:ring-red-500 focus:border-[var(--err-border)]0",
            className
          )}
          {...props}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    );
  }
);
DatePicker.displayName = "DatePicker";
