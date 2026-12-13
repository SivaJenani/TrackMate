'use client';

import { useState } from 'react';
import Link from 'next/link';
import { setAnalyticsChoice } from '@/components/admin/SiteActivity';

export default function PrivacyChoices() {
  const [result, setResult] = useState('');
  function choose(value: 'allow' | 'decline') {
    setResult(setAnalyticsChoice(value)
      ? (value === 'allow' ? 'Optional analytics allowed on this browser.' : 'Optional analytics turned off on this browser.')
      : 'This browser could not save the choice. Optional analytics stays off when browser storage is unavailable.');
  }
  const button = 'rounded-lg border border-white/20 px-4 py-3 text-sm font-medium hover:bg-white/10';
  return (
    <main className="min-h-screen bg-[#090D19] px-5 py-12 text-[#edf2f8]">
      <div className="mx-auto max-w-xl space-y-5">
        <Link href="/" className="text-sm text-[#36d2ff] hover:underline">Back to TrackMate</Link>
        <h1 className="text-3xl font-semibold">Privacy choices</h1>
        <p>TrackMate stores the email for your account, the date you joined, and your last sign-in. Only authorized TrackMate admins can view the account list.</p>
        <p>Optional analytics counts page views and estimates how many browsers visit each day. If you’re signed in and opt in, it also shows whether you used TrackMate in the last 15 minutes. Visit records do not store your email, IP address, full URL, or what you enter into TrackMate.</p>
        <p>Visit counts include only browsers that allow analytics. Browser identifiers rotate daily, and visit data is retained for up to 30 days, with expired rows cleared when new activity is recorded. Recent account activity records expire after one day. Turning analytics off stops collection on this browser, but doesn’t erase earlier measurements.</p>
        {process.env.NEXT_PUBLIC_TRACKMATE_ANALYTICS === 'true' && <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => choose('decline')} className={button}>Turn off analytics</button>
          <button type="button" onClick={() => choose('allow')} className={button}>Allow analytics</button>
        </div>}
        <p role="status" className="text-sm text-[#bec8d5]">{result}</p>
      </div>
    </main>
  );
}
