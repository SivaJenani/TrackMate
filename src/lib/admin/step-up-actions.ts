'use server';

import { randomInt } from 'node:crypto';
import { headers } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { trackMateSiteOrigin } from '@/lib/supabase/site-origin';
import { ownerPasswordSession, isAdminSlug } from './server';
import { clearAdminUnlock, markAdminEmailVerified, stepUpSecret, updateChallenge } from './step-up';
import { sendAdminCode } from './step-up-mail';

export type StepUpState = { phase: 'start' | 'sent'; message?: string };

async function allowedOrigin() {
  const origin = trackMateSiteOrigin();
  return !!origin && (await headers()).get('origin') === origin;
}

export async function adminEmailAction(slug: string, prev: StepUpState, form: FormData): Promise<StepUpState> {
  if (!isAdminSlug(slug) || !(await allowedOrigin()) || !stepUpSecret()) return { phase: 'start', message: 'Verification is not available.' };
  const session = await ownerPasswordSession(await createServerSupabaseClient());
  if (!session) return { phase: 'start', message: 'Verification is not available. Sign in to TrackMate again.' };
  const action = form.get('step');
  if (action === 'send') {
    const code = String(randomInt(0, 1000000)).padStart(6, '0');
    if (!(await updateChallenge(session, 'send', code))) return { phase: prev.phase, message: 'Wait at least a minute before requesting another code. If this keeps happening, please try again later.' };
    if (await sendAdminCode(session.email, code)) return { phase: 'sent', message: 'Check your TrackMate email. Use the most recent code within 10 minutes.' };
    // Keep the per-account send cooldown on ambiguous/provider failures, too.
    return { phase: 'sent', message: 'We couldn’t confirm delivery. Check your inbox, or wait a minute and try again.' };
  }
  const code = form.get('code');
  if (action !== 'verify' || typeof code !== 'string' || !/^\d{6}$/.test(code.trim())) return { phase: 'sent', message: 'Enter all six digits.' };
  if (!(await updateChallenge(session, 'verify', code.trim()))) return { phase: 'sent', message: 'That code is wrong, expired, or has too many attempts. Try the newest email or request a new code.' };
  if (!(await markAdminEmailVerified(slug, session))) return { phase: 'sent', message: 'Verification expired. Request a new code.' };
  redirect(`/${slug}`);
}

export async function signOutAdmin(slug: string) {
  if (!isAdminSlug(slug) || !(await allowedOrigin())) notFound();
  await clearAdminUnlock(slug);
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/auth/login');
}
