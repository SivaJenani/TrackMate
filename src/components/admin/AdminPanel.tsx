import Link from 'next/link';
import { Activity, ArrowLeft, ArrowRight, Eye, Fingerprint, LogIn, Search, ShieldCheck, UsersRound } from 'lucide-react';
import LogoMark from '@/components/layout/Logo';
import { signOutAdmin } from '@/lib/admin/step-up-actions';
import { type AdminReport } from '@/lib/admin/report';

const n = new Intl.NumberFormat('en-IN');
const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const datetime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const pages: Record<string, string> = { '/': 'Home', '/auth/login': 'Sign in', '/auth/signup': 'Sign up', '/auth/forgot-password': 'Password reset', '/dashboard': 'Dashboard', '/tasks': 'Tasks', '/goals': 'Goals', '/habits': 'Habits', '/calendar': 'Calendar', '/notifications': 'Inbox', '/profile': 'Profile', '/settings': 'Settings' };
const muted = 'text-[#a6b2c5]';
const card = 'rounded-xl border border-[#263248] bg-[#101727]';
const focus = 'outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#36d2ff]';

export default function AdminPanel({ adminPath, report, query, page, analytics, preview = false }: { adminPath: string; report: AdminReport; query: string; page: number; analytics: boolean; preview?: boolean }) {
  const stats = [
    { label: 'Registered accounts', value: report.accounts, detail: 'All TrackMate accounts', icon: UsersRound },
    { label: 'Accounts signed in', value: report.signedIn, detail: 'Signed in at least once', icon: LogIn },
    { label: 'Active accounts', value: report.active, detail: 'Seen in the last 15 minutes', icon: Activity },
    { label: 'Website views', value: report.views, detail: 'Last 7 calendar days', icon: Eye },
  ];
  const max = Math.max(1, ...report.daily.map((entry) => entry.views));
  const lastPage = Math.max(1, Math.ceil(report.matched / 20));
  const link = (change: number) => `${adminPath}?${new URLSearchParams({ page: String(change), ...(query ? { q: query } : {}) })}`;
  return (
    <main className="min-h-screen bg-[#090D19] pb-12 text-[#edf2f8]">
      <header className="border-b border-[#263248]">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-y-2 px-4 py-3 sm:px-7">
          <div className="flex items-center gap-2.5 font-semibold"><LogoMark className="size-8" /> TrackMate</div>
          <div className="flex flex-wrap items-center gap-4"><Link href="/dashboard" className={`inline-flex min-h-9 items-center gap-2 text-xs text-[#a6b2c5] hover:text-white sm:text-sm ${focus}`}><ArrowLeft aria-hidden="true" className="size-4" /> Back to app</Link><form action={signOutAdmin.bind(null, adminPath.slice(1))}><button type="submit" className={`min-h-9 text-xs text-[#a6b2c5] hover:text-white sm:text-sm ${focus}`}>Sign out</button></form></div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-6 px-4 pt-7 sm:px-7 sm:pt-10">
        <section aria-labelledby="admin-title">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-[.09em] text-[#36d2ff] uppercase"><ShieldCheck aria-hidden="true" className="size-4" /> Owner access</p>
          <h1 id="admin-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">Admin overview</h1>
          <p className={`mt-2 text-sm ${muted}`}>TrackMate accounts, recent activity, and site visits.</p>
          {preview && <p className="mt-3 inline-block rounded-md bg-amber-300/10 px-2.5 py-1 text-xs text-amber-200">Preview · Sample data only</p>}
        </section>
        <section aria-label="Totals" className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {stats.map(({ label, value, detail, icon: Icon }, index) => <div key={label} className={`${card} min-w-0 p-3 sm:p-4`}>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#bdc8d8] sm:gap-2 sm:text-sm"><Icon aria-hidden="true" className="size-4 shrink-0 text-[#36d2ff]" /> {label}</div>
            <p className="text-2xl font-semibold tabular-nums sm:text-3xl">{index >= 2 && !analytics ? 'Off' : n.format(value)}</p>
            <p className={`mt-1 text-[11px] leading-snug sm:text-xs ${muted}`}>{detail}</p>
          </div>)}
        </section>
        <section aria-labelledby="accounts-title" className={`${card} min-w-0 overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
            <div><h2 id="accounts-title" className="font-semibold">User accounts</h2><p className={`mt-1 text-xs ${muted}`}>{n.format(report.matched)} {report.matched === 1 ? 'account' : 'accounts'}{query ? ' found' : ''} · Times in UTC</p></div>
            <form aria-label="Search accounts" action={adminPath} className="flex w-full max-w-sm gap-2 sm:w-auto">
              <label className="sr-only" htmlFor="user-search">Find by email</label>
              <input id="user-search" type="search" maxLength={150} name="q" defaultValue={query} placeholder="Find by email" className={`min-h-10 min-w-0 flex-1 rounded-lg border border-[#34425c] bg-[#090D19] px-3 text-sm ${focus}`} />
              <button type="submit" className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#34425c] px-3 text-xs font-medium hover:bg-[#1c2940] ${focus}`}><Search aria-hidden="true" className="size-4" /> Search</button>
            </form>
          </div>
          {report.users.length ? <div role="table" aria-label="User accounts">
            <div role="row" className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] gap-3 border-y border-[#263248] bg-[#0c1220] px-5 py-2.5 text-xs text-[#a6b2c5] sm:grid">
              {['Email', 'Signed up', 'Last sign-in', 'Recent activity'].map((label) => <span key={label} role="columnheader">{label}</span>)}
            </div>
            {report.users.map((user) => <div key={user.id} role="row" className="grid grid-cols-2 items-center gap-x-3 gap-y-2 border-t border-[#263248] px-4 py-3 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] sm:px-5 sm:first:border-none">
              <span role="cell" className="col-span-2 min-w-0 break-all font-medium sm:col-auto">{user.email || 'No email'}</span>
              <span role="cell" className={`text-xs ${muted}`}><span className="mb-0.5 block text-[10px] sm:hidden">Signed up</span>{date.format(new Date(user.created_at))}</span>
              <span role="cell" className={`text-xs ${muted}`}><span className="mb-0.5 block text-[10px] sm:hidden">Last sign-in</span>{user.last_sign_in_at ? datetime.format(new Date(user.last_sign_in_at)) : 'Never'}</span>
              <span role="cell" className="col-span-2 sm:col-auto">{analytics && user.active ? <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-300/10 px-2 py-1 text-[11px] font-medium text-[#7ce6ff]"><span className="size-1.5 rounded-full bg-[#36d2ff]" /> Active recently</span> : <span className={`text-xs ${muted}`}>{analytics ? 'Not seen recently' : 'Tracking off'}</span>}</span>
            </div>)}
          </div> : <p className={`border-t border-[#263248] px-4 py-8 text-center text-sm ${muted}`}>{query ? 'No accounts match that email.' : page > 1 ? 'No accounts on this page.' : 'No TrackMate accounts yet.'}</p>}
          {(page > 1 || page < lastPage || query) && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#263248] p-4 text-xs text-[#bdc8d8] sm:px-5">
            <span>{page > lastPage ? 'Outside results' : `Page ${page} of ${lastPage}`}{query && <> · <Link className={`underline ${focus}`} href={adminPath}>Clear search</Link></>}</span>
            <div className="flex gap-3">{page > 1 && <Link className={`flex items-center gap-1 py-1 hover:text-white ${focus}`} href={link(page > lastPage ? lastPage : page - 1)}><ArrowLeft aria-hidden="true" className="size-4" /> Previous</Link>}{page < lastPage && <Link className={`flex items-center gap-1 py-1 hover:text-white ${focus}`} href={link(page + 1)}>Next <ArrowRight aria-hidden="true" className="size-4" /></Link>}</div>
          </div>}
        </section>
        <section aria-labelledby="visits-title" className={`${card} p-4 sm:p-5`}>
          <div className="mb-4 flex items-start justify-between gap-3">
            <div><h2 id="visits-title" className="font-semibold">Website visits</h2><p className={`mt-1 text-xs ${muted}`}>Last 7 days · UTC · Opted-in browsers only</p></div>
            <Fingerprint aria-hidden="true" className="size-5 shrink-0 text-[#36d2ff]" />
          </div>
          {!analytics ? <p className={`text-sm ${muted}`}>Optional analytics is off. Nothing new is being collected.</p> : !report.views ? <p className={`text-sm ${muted}`}>No visits recorded yet. There is no historical data before tracking starts.</p> : <div className="grid gap-5 md:grid-cols-2 md:gap-7">
            <div>
              <div className="mb-3 grid grid-cols-[4.25rem_1fr_4rem] gap-3 text-[11px] font-semibold text-[#a6b2c5]"><span>Day</span><span>Views</span><span className="text-right">Browsers</span></div>
              <ul aria-label="Daily visits" className="space-y-2.5">{report.daily.map((entry) => <li key={entry.day} className="grid min-w-0 grid-cols-[4.25rem_1fr_4rem] items-center gap-3 text-xs">
                <span className={muted}>{day.format(new Date(`${entry.day}T00:00:00Z`))}</span><span className="flex items-center gap-2"><span aria-hidden="true" className="h-2.5 grow rounded bg-[#1c2940]"><span className="block h-full rounded bg-[#36d2ff]" style={{ width: `${entry.views / max * 100}%` }} /></span><span className="w-9 text-right tabular-nums">{n.format(entry.views)}</span></span><span className="text-right tabular-nums">{n.format(entry.browsers)}</span>
              </li>)}</ul>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold text-[#a6b2c5]">Views by page</h3>
              <ul className="divide-y divide-[#263248]">{report.pages.map((entry) => <li key={entry.path} className="flex items-center justify-between gap-2 py-2 text-xs"><span>{pages[entry.path] || entry.path}</span><span className="tabular-nums">{n.format(entry.views)}</span></li>)}</ul>
            </div>
          </div>}
          {analytics && <p className={`mt-4 border-t border-[#263248] pt-3 text-[11px] leading-relaxed ${muted}`}>One view per page per browser per minute. Unique browsers are an estimate, not a count of individual people. “Active” means opted-in account activity in the last 15 minutes, not necessarily online now.</p>}
        </section>
      </div>
    </main>
  );
}
