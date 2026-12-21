"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Turns task reminders whose time has come into Inbox notifications while the
 * app is open. Checks once shortly after load, then every minute, and again
 * whenever the tab comes back to the front. Server-side scheduling can run the
 * same job through /api/cron/reminders?mode=due.
 */
export function ReminderWatcher() {
  const router = useRouter();

  useEffect(() => {
    let stopped = false;

    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/reminders/due", { method: "POST" });
        if (!res.ok || stopped) return;
        const data = (await res.json()) as { fired?: number };
        if (data.fired && data.fired > 0) {
          window.dispatchEvent(new Event("trackmate:notifications-updated"));
          router.refresh();
        }
      } catch {
        /* offline or server hiccup: next tick retries */
      }
    };

    const first = setTimeout(tick, 3000);
    const id = setInterval(tick, 60000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      stopped = true;
      clearTimeout(first);
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  return null;
}
