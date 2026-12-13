"use client";

import { type TextareaHTMLAttributes, forwardRef } from "react";
import clsx from "clsx";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  showCount?: boolean;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, maxLength, showCount = false, className, id, value, ...rest }, ref) => {
    const textareaId = id || label?.toLowerCase().replace(/\s+/g, "-");
    const charCount = typeof value === "string" ? value.length : 0;

    return (
      <div className={clsx("w-full", className)}>
        {label && (
          <label
            htmlFor={textareaId}
            className="mb-1.5 block text-sm font-medium text-[var(--text-2)]"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          maxLength={maxLength}
          value={value}
          className={clsx(
            "w-full resize-y rounded-xl border bg-[var(--surface-2)] px-4 py-2.5 text-sm text-[var(--text)] placeholder-[var(--text-muted)] transition-colors",
            "focus:border-[var(--accent-hover)] focus:outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--accent-hover)_30%,transparent)]",
            error
              ? "border-[var(--err-border)]0 focus:border-[var(--err-border)]0 focus:ring-red-500/30"
              : "border-[var(--border)]"
          )}
          rows={4}
          {...rest}
        />
        <div className="mt-1.5 flex items-center justify-between">
          {error ? (
            <p className="text-xs text-red-500">{error}</p>
          ) : (
            <span />
          )}
          {showCount && maxLength && (
            <p className="text-xs text-[var(--text-muted)]">
              {charCount}/{maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

export { Textarea };
