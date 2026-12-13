'use client';

import { useActionState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { adminEmailAction, type StepUpState } from '@/lib/admin/step-up-actions';

export default function AdminEmailGate({ slug }: { slug: string }) {
  const [state, action, busy] = useActionState<StepUpState, FormData>(adminEmailAction.bind(null, slug), { phase: 'start' });
  return <main className="grid min-h-screen place-items-center bg-[#090D19] p-4 text-[#edf2f8]">
    <div className="w-full max-w-sm rounded-2xl border border-[#263248] bg-[#101727] p-6 sm:p-8">
      <ShieldCheck aria-hidden="true" className="mb-4 size-7 text-[#36d2ff]" />
      <h1 className="text-2xl font-semibold tracking-tight">Verify admin access</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#a6b2c5]">Get a six-digit code at your TrackMate email. Enter it here, then verify your authenticator to open the admin panel.</p>
      {state.phase === 'sent' && <form action={action} className="mt-5 grid gap-3">
        <label htmlFor="admin-code" className="text-sm font-medium">Email code</label>
        <input type="text" id="admin-code" name="code" required autoComplete="one-time-code" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" className="min-h-11 w-full rounded-lg border border-[#34425c] bg-[#090D19] px-3 text-base tracking-[.2em] outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#36d2ff]" />
        <button name="step" value="verify" type="submit" disabled={busy} className="min-h-11 rounded-lg bg-[#36d2ff] px-3 text-sm font-semibold text-[#090D19] disabled:opacity-60">Verify code</button>
      </form>}
      <form action={action} className="mt-4">
        <button name="step" value="send" type="submit" disabled={busy} className="min-h-11 w-full rounded-lg border border-[#34425c] px-3 text-sm hover:bg-[#1c2940] disabled:opacity-60">{state.phase === 'start' ? 'Send code' : 'Send a new code'}</button>
      </form>
      {state.message && <p role="status" className="mt-4 text-sm text-[#bdc8d8]">{state.message}</p>}
    </div>
  </main>;
}
