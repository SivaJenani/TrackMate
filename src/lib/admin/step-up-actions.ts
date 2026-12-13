'use server';

import { headers } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { trackMateSiteOrigin } from '@/lib/supabase/site-origin';
import { isAdminSlug } from './server';
import { clearAdminUnlock } from './step-up';

export async function signOutAdmin(slug: string) {
  const origin = trackMateSiteOrigin();
  if (!isAdminSlug(slug) || !origin || (await headers()).get('origin') !== origin) notFound();
  await clearAdminUnlock(slug);
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut({ scope: 'local' });
  redirect('/auth/login');
}
