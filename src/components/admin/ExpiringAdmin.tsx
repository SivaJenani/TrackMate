'use client';

import { useEffect, useState, type ReactNode } from 'react';

export default function ExpiringAdmin({ deadline, children }: { deadline: number; children: ReactNode }) {
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    function check() {
      if (Date.now() >= deadline * 1000) setLocked(true);
    }
    check();
    const timer = window.setTimeout(check, Math.max(0, deadline * 1000 - Date.now()));
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
    };
  }, [deadline]);
  if (locked) return <main className="grid min-h-screen place-items-center bg-[#090D19] p-5 text-[#edf2f8]">
    <div className="max-w-sm"><h1 className="text-2xl font-semibold">Admin session expired</h1><p className="my-3 text-sm text-[#a6b2c5]">Verify with a fresh authenticator code to continue.</p><button type="button" onClick={() => window.location.reload()} className="min-h-11 rounded-lg bg-[#36d2ff] px-4 text-sm font-semibold text-[#090D19]">Verify again</button></div>
  </main>;
  return children;
}
