'use client';

import { useActionState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { authenticatorAction, type FactorForm } from '@/lib/admin/authenticator-actions';

const primary='min-h-11 rounded-lg bg-[#36d2ff] px-3 text-sm font-semibold text-[#090D19] disabled:opacity-60';
const secondary='min-h-11 rounded-lg border border-[#34425c] px-3 text-sm hover:bg-[#1c2940] disabled:opacity-60';
const field='min-h-11 w-full rounded-lg border border-[#34425c] bg-[#090D19] px-3 text-base tracking-wide outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#36d2ff]';

export default function AdminAuthenticatorGate({ slug, enrolled, pending }: {slug:string;enrolled:boolean;pending:boolean}) {
  const [state, action, busy] = useActionState<FactorForm,FormData>(authenticatorAction.bind(null,slug),{});
  const canCheck = enrolled || !!state.backup;
  const setup = !!state.qr && !state.backup;
  return <main className="grid min-h-screen place-items-center bg-[#090D19] p-4 text-[#edf2f8]">
    <div className="w-full max-w-sm rounded-2xl border border-[#263248] bg-[#101727] p-6 sm:p-8">
      <ShieldCheck aria-hidden="true" className="mb-4 size-7 text-[#36d2ff]" />
      <h1 className="text-2xl font-semibold tracking-tight">{state.backup ? 'Save your backup codes' : setup ? 'Connect your authenticator' : canCheck ? 'Verify your authenticator' : 'Set up your authenticator'}</h1>
      {state.backup ? <>
        <p className="mt-2 text-sm text-[#a6b2c5]">These codes are shown only once. Save them in a password manager or a safe offline place. Each can be used once to set up a replacement phone after email verification.</p>
        <ul aria-label="Backup codes" className="my-4 grid gap-1 rounded-lg bg-[#090D19] p-3 font-mono text-sm text-[#d2dce7]">{state.backup.map((code)=><li key={code}>{code}</li>)}</ul>
        <p className="mb-3 text-sm text-[#a6b2c5]">After saving them, go back and enter the next six-digit code from your phone.</p>
        <button type="button" onClick={()=>window.location.reload()} className={`${primary} w-full`}>I saved my codes</button>
      </> : <>
        {setup ? <>
          <p className="mt-2 text-sm text-[#a6b2c5]">Scan this with an authenticator app on your phone, then enter the code it shows.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mx-auto my-4 max-w-full rounded-lg" src={state.qr} alt="Scan this TrackMate setup QR code in your authenticator app" width={224} height={224} />
          <details className="text-sm text-[#a6b2c5]"><summary className="cursor-pointer">Can’t scan? Enter the setup key</summary><p className="mt-2 break-all rounded-lg bg-[#090D19] p-2 font-mono">{state.manualKey}</p><p className="mt-1 text-xs">Use time-based, 6 digits, 30 seconds. Keep this key private.</p></details>
        </> : <p className="mt-2 text-sm text-[#a6b2c5]">{canCheck ? 'Enter the six-digit code shown in your authenticator app.' : 'Use a free authenticator app on your phone. You’ll get backup codes in case you lose it.'}</p>}
        {(setup || canCheck) && <form action={action} className="mt-4 grid gap-3">
          <label htmlFor="trackmate-totp" className="text-sm font-medium">Authenticator code</label>
          <input id="trackmate-totp" name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required className={field} />
          <button name="action" value={setup?'confirm':'verify'} disabled={busy} className={primary}>{setup?'Confirm setup':'Verify code'}</button>
        </form>}
        {!setup && (!canCheck || pending) && <form action={action} className="mt-4 grid"><button name="action" value={pending?'resume':'begin'} disabled={busy} className={primary}>{pending?'Resume phone setup':'Set up on my phone'}</button></form>}
        {canCheck && !setup && !pending && <details className="mt-4 text-sm text-[#a6b2c5]">
          <summary className="cursor-pointer">Lost your phone?</summary>
          <form action={action} className="mt-3 grid gap-3"><label htmlFor="trackmate-backup">One of your saved backup codes</label><input id="trackmate-backup" name="code" required autoComplete="off" maxLength={23} className={field}/><button name="action" value="recover" disabled={busy} className={secondary}>Set up a replacement phone</button></form>
        </details>}
      </>}
      {state.message && <p role="status" className="mt-4 text-sm text-[#bdc8d8]">{state.message}</p>}
    </div>
  </main>;
}
