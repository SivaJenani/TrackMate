'use client';

import { useEffect, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { setAnalyticsChoice } from './SiteActivity';
import { ANALYTICS_PREFERENCE } from '@/lib/admin/activity';

export default function PrivacyChoicesPanel() {
  const [status,setStatus] = useState('');
  const [asking,setAsking] = useState<'allow' | 'decline' | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
    const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (navigator.doNotTrack === '1' || browser.globalPrivacyControl) { setStatus('Off. Your browser’s privacy setting is honored.'); return; }
    try { setStatus(localStorage.getItem(ANALYTICS_PREFERENCE) === 'allow' ? 'Analytics is on for this browser.' : 'Analytics is off for this browser.'); }
    catch { setStatus('Analytics is off because browser storage is unavailable.'); }
    }, 0);
    return () => window.clearTimeout(timer);
  },[]);
  function choose(value: 'allow' | 'decline') {
    setAsking(null);
    const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
    const success = setAnalyticsChoice(value);
    if (!success) return setStatus('This browser could not save your choice.');
    if (value === 'allow' && (navigator.doNotTrack === '1' || browser.globalPrivacyControl)) return setStatus('Analytics remains off. Your browser’s privacy setting is honored.');
    setStatus(value === 'allow' ? 'Analytics is on for this browser.' : 'Analytics is off for this browser.');
  }
  const button='min-h-11 rounded-lg border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-5)]';
  return <section className="space-y-4 rounded-2xl border border-[color-mix(in_srgb,var(--line)_8%,transparent)] bg-[var(--surface)] p-5 sm:p-6">
    <h3 className="text-base font-semibold text-[var(--text)]">Optional analytics</h3>
    <p className="text-sm leading-relaxed text-[var(--text-muted)]">TrackMate can count page visits and recent signed-in activity if you allow it. There are no ads or third-party trackers. You can turn this off any time and keep using TrackMate.</p>
    <p className="text-sm leading-relaxed text-[var(--text-muted)]">Visit counts do not include your email, IP address or what you enter. Browser identifiers rotate daily. Visit data is kept for up to 30 days and recent account activity for one day.</p>
    <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>setAsking('decline')} className={button}>Turn off analytics</button><button type="button" onClick={()=>setAsking('allow')} className={button}>Allow analytics</button></div>
    <p role="status" className="text-sm text-[var(--text-muted)]">{status}</p>
    <ConfirmDialog
      isOpen={asking === 'decline'}
      onClose={()=>setAsking(null)}
      onConfirm={()=>choose('decline')}
      title="Turn off analytics"
      note="TrackMate will stop counting visits and recent activity from this browser."
      confirmText="Turn off"
      variant="info"
    />
    <ConfirmDialog
      isOpen={asking === 'allow'}
      onClose={()=>setAsking(null)}
      onConfirm={()=>choose('allow')}
      title="Allow analytics"
      note="TrackMate will count visits and recent activity from this browser. No ads, no third-party trackers."
      confirmText="Allow"
      variant="info"
    />
  </section>;
}
