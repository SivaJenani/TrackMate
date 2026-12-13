'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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

  if (!enabled || !path || choice === 'unavailable') return null;
  const panel = 'fixed inset-x-3 bottom-20 z-50 ml-auto max-w-sm rounded-xl border border-white/15 bg-[#101827] p-4 text-[#ecf0e5] shadow-xl sm:bottom-4';
  if (choice !== 'unset') {
    return <Link href="/privacy" className="fixed bottom-[4.6rem] right-3 z-40 rounded-md border border-white/15 bg-[#101827] px-2 py-1 text-xs text-[#bec8d5] hover:text-white sm:bottom-3">Privacy choices</Link>;
  }
  return (
    <aside className={panel} aria-label="Optional analytics">
      <p className="text-sm font-semibold">Help improve TrackMate?</p>
      <p className="mt-1 text-sm text-[#bec8d5]">If you allow it, TrackMate counts page visits and recent signed-in activity. No ads or third-party trackers. <Link href="/privacy" className="underline">Details</Link></p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setAnalyticsChoice('decline')} className="min-h-10 rounded-md border border-white/20 px-3 text-sm hover:bg-white/10">No thanks</button>
        <button type="button" onClick={() => setAnalyticsChoice('allow')} className="min-h-10 rounded-md bg-[#36d2ff] px-3 text-sm font-semibold text-[#090D19] hover:bg-[#80e4ff]">Allow analytics</button>
      </div>
    </aside>
  );
}
