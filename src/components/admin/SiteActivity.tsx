'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { activityPath, signedInPage, ANALYTICS_PREFERENCE, ANALYTICS_CHANGE, BROWSER_KEY } from '@/lib/admin/activity';

type Choice = 'allow' | 'decline' | 'unset' | 'unavailable';
const enabled = process.env.NEXT_PUBLIC_TRACKMATE_ANALYTICS === 'true';

function readChoice(): Choice {
  const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (browser.doNotTrack === '1' || browser.globalPrivacyControl) return 'unavailable';
  try {
    const value = localStorage.getItem(ANALYTICS_PREFERENCE);
    return value === 'allow' || value === 'decline' ? value : 'unset';
  } catch { return 'unavailable'; }
}

export function setAnalyticsChoice(choice: 'allow' | 'decline') {
  try {
    localStorage.setItem(ANALYTICS_PREFERENCE, choice);
    if (choice === 'decline') localStorage.removeItem(BROWSER_KEY);
    window.dispatchEvent(new Event(ANALYTICS_CHANGE));
    return true;
  } catch { return false; }
}

function browserKey(): string {
  let key = localStorage.getItem(BROWSER_KEY);
  if (!key || !/^[a-f0-9]{32}$/.test(key)) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(BROWSER_KEY, key);
  }
  return key;
}

export default function SiteActivity() {
  const path = activityPath(usePathname());
  const [choice, setChoice] = useState<Choice>('unavailable');
  useEffect(() => {
    if (!enabled) return;
    const sync = () => setChoice(readChoice());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(ANALYTICS_CHANGE, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(ANALYTICS_CHANGE, sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !path || choice !== 'allow') return;
    const keepPath = path;
    let nextPresence = 0;
    let pendingView = true;
    function send(view: boolean) {
      if (document.visibilityState !== 'visible' || readChoice() !== 'allow') return;
      try {
        void fetch('/api/site-activity', {
          method: 'POST', credentials: 'same-origin', keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: keepPath, browser: browserKey(), view }),
        }).catch(() => {});
      } catch { /* Analytics never blocks navigation or feature use. */ }
      nextPresence = Date.now() + 5 * 60_000;
    }
    function sendView() {
      if (!pendingView || document.visibilityState !== 'visible') return;
      pendingView = false;
      send(true);
    }
    function interact() {
      if (signedInPage(keepPath) && Date.now() >= nextPresence) send(false);
    }
    sendView();
    document.addEventListener('visibilitychange', sendView);
    document.addEventListener('pointerdown', interact, { passive: true });
    document.addEventListener('keydown', interact);
    return () => {
      document.removeEventListener('visibilitychange', sendView);
      document.removeEventListener('pointerdown', interact);
      document.removeEventListener('keydown', interact);
    };
  }, [path, choice]);

  return null;
}
