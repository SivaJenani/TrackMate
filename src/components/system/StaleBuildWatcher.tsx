"use client";

import { useEffect } from "react";

// Session-scoped, so a reload never loops: the new id is written before reloading.
const KEY = "trackmate-build-id";

/**
 * Reloads the tab once when a new deployment is live.
 *
 * A page that stays open keeps running the JavaScript it loaded with, so a new
 * deploy never appears until the tab is reloaded. This checks the build id when
 * the tab becomes visible and reloads when it no longer matches.
 */
export function StaleBuildWatcher() {
  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      try {
        const response = await fetch("/api/version", { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { id?: string };
        if (cancelled || !data.id) return;
        const seen = window.sessionStorage.getItem(KEY);
        if (seen && seen !== data.id) {
          window.sessionStorage.setItem(KEY, data.id);
          window.location.reload();
          return;
        }
        window.sessionStorage.setItem(KEY, data.id);
      } catch {
        // offline or blocked: try again next time the tab is shown
      }
    };

    void check();

    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  return null;
}
