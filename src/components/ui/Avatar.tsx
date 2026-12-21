"use client";

import { cn } from "@/lib/utils";
import { DefaultAvatar } from "./DefaultAvatar";

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-lg",
};

export function Avatar({ src, name = "", size = "md", className }: AvatarProps) {

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn("rounded-full object-cover", sizeClasses[size], className)}
      />
    );
  }

  return <DefaultAvatar className={cn(sizeClasses[size], className)} label={name ? `${name} profile picture` : "Default profile picture"} />;
}
