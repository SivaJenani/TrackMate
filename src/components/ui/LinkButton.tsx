"use client";

import { ExternalLink } from "lucide-react";

export function LinkButton({ href, className = "", onOpen, compact = false }: { href?: string | null; className?: string; onOpen?: () => void; compact?: boolean }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => { e.stopPropagation(); onOpen?.(); }}
      aria-label="Open link"
      title={href}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--accent)_40%,transparent)] ${compact ? "h-5 w-5 justify-center" : "px-2 py-0.5"} text-[11px] font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)]/10 ${className}`}
    >
      <ExternalLink className="h-3 w-3" />{compact ? null : " Open"}
    </a>
  );
}
