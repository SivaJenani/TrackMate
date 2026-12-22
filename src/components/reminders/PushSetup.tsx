"use client";

import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import toast from "react-hot-toast";

const DISMISS_KEY = "trackmate:push-dismissed-at";
const WEEK = 7 * 24 * 60 * 60 * 1000;

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/**
 * One-time prompt that turns task reminders into system notifications on this
 * device. Nothing is asked until the user taps Enable.
 */
export function PushSetup() {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!key) return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    if (Notification.permission === "denied") return;
    if (Notification.permission === "granted") {
      // Already allowed: make sure this device still has a stored
      // subscription, then stay quiet.
      void (async () => {
        try {
          const registration = await navigator.serviceWorker.register("/sw.js");
          await navigator.serviceWorker.ready;
          let subscription = await registration.pushManager.getSubscription();
          if (!subscription) {
            subscription = await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(key),
            });
          }
          await fetch("/api/push/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subscription: subscription.toJSON() }),
          });
        } catch {
          /* no push on this device */
        }
      })();
      return;
    }
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < WEEK) return;
    const timer = setTimeout(() => setVisible(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  };

  const enable = async () => {
    const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!key) return;
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        // Not a failure: the browser is blocking us and only the user can
        // undo that. Keep the card up and explain the steps instead.
        setBlocked(true);
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key),
        });
      }
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      if (!res.ok) throw new Error("subscribe failed");
      setEnabled(true);
      toast.success("Notifications on for this device");
      setTimeout(() => setVisible(false), 2200);
    } catch {
      toast.error("Could not turn on notifications on this device");
      setVisible(false);
    } finally {
      setBusy(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 w-[calc(100%-2rem)] max-w-xs rounded-xl border border-[color-mix(in_srgb,var(--line)_12%,transparent)] bg-[var(--surface-2)] p-3.5 shadow-[0_18px_40px_rgba(0,0,0,0.5)]">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)]">
          <Bell className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-[var(--text)]">Task reminders</p>
          <p className="mt-0.5 text-[11.5px] leading-4 text-[var(--text-muted-3)]">
            {blocked
              ? "Your browser is blocking notifications for this site. To fix it: open the site settings from the address bar, set Notifications to Allow, reload this page, then tap Enable again."
              : enabled
                ? "On for this device. You will get a notification when a reminder is due."
                : "Get a notification on this device when a reminder is due."}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            {blocked ? (
              <button
                type="button"
                onClick={dismiss}
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[12px] font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90"
              >
                Got it
              </button>
            ) : (
              <button
                type="button"
                onClick={enable}
                disabled={busy || enabled}
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-[12px] font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {enabled ? "Enabled" : busy ? "Turning on..." : "Enable"}
              </button>
            )}
            {!blocked && (
              <button type="button" onClick={dismiss} className="rounded-lg px-2 py-1.5 text-[12px] font-medium text-[var(--text-muted-3)] hover:text-[var(--text)]">
                Not now
              </button>
            )}
          </div>
        </div>
        <button type="button" onClick={dismiss} aria-label="Close" className="rounded p-1 text-[var(--text-faint)] hover:text-[var(--text)]">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
