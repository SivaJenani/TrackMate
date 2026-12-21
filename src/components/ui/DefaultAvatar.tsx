"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Default profile picture: a person silhouette (round head, rounded shoulders)
 * drawn as SVG, so it stays crisp at any size and follows the theme. Shown
 * wherever a user has not uploaded a photo.
 */
export function DefaultAvatar({ className, label = "Default profile picture" }: { className?: string; label?: string }) {
  const clipId = `avatar-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 40 40" role="img" aria-label={label} className={cn("block shrink-0 rounded-full", className)}>
      <defs>
        <clipPath id={clipId}>
          <circle cx="20" cy="20" r="20" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="40" height="40" fill="color-mix(in srgb, var(--accent) 14%, var(--surface-2))" />
        <circle cx="20" cy="15.4" r="6.3" fill="var(--accent)" fillOpacity="0.9" />
        <path d="M6.4 40c0-7.6 6.1-12.6 13.6-12.6S33.6 32.4 33.6 40Z" fill="var(--accent)" fillOpacity="0.9" />
      </g>
    </svg>
  );
}
