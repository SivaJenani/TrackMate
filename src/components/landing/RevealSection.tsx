"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef } from "react";

export default function RevealSection({
  as: Tag = "section",
  repeat = false,
  ...props
}: ComponentPropsWithoutRef<"section"> & {
  as?: "nav" | "section" | "article";
  repeat?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = ref.current;
    if (!section || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        section.toggleAttribute("data-revealed", entry.isIntersecting);
        if (entry.isIntersecting && !repeat) {
          observer.disconnect();
          break;
        }
      }
    }, { rootMargin: repeat ? "0px" : "0px 0px 32px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, [repeat]);

  return <Tag ref={ref} {...props} />;
}
