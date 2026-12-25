"use client";

import { useEffect, useState } from "react";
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
  // A saved photo can stop loading (removed file, blocked host). Show the
  // default avatar then, instead of the browser's broken image and alt text.
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className={cn("rounded-full object-cover", sizeClasses[size], className)}
      />
    );
  }

  return <DefaultAvatar className={cn(sizeClasses[size], className)} label={name ? `${name} profile picture` : "Default profile picture"} />;
}
