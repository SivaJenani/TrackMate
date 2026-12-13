import 'server-only';
import { createClient } from '@supabase/supabase-js';

export function adminService() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

export function isTrackMateAdmin(userId: string, email: string): boolean {
  const id = process.env.TRACKMATE_ADMIN_USER_ID?.trim();
  const address = process.env.TRACKMATE_ADMIN_EMAIL?.trim().toLowerCase();
  return !!id && !!address && userId === id && email.toLowerCase() === address;
}

export function isAdminSlug(slug: string): boolean {
  // Invalid or missing configuration never exposes a fallback route.
  const expected = process.env.TRACKMATE_ADMIN_PATH;
  return !!expected && /^manage-[a-f0-9]{32}$/.test(expected) && slug === expected;
}

export async function ownerPasswordSession(
  supabase: Awaited<ReturnType<typeof import('@/lib/supabase/server').createServerSupabaseClient>>,
): Promise<{ userId: string; email: string; sessionId: string } | null> {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user?.email || !user.email_confirmed_at || user.is_anonymous || !isTrackMateAdmin(user.id, user.email)) return null;
    // A verified Auth session must prove it used the existing password login.
    const { data, error: claimError } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (claimError || claims?.sub !== user.id ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(claims.session_id) ||
      !Array.isArray(claims.amr) || !claims.amr.some((item) =>
        typeof item === 'string' ? item === 'password' : item?.method === 'password')) return null;
    return { userId: user.id, email: user.email, sessionId: claims.session_id };
  } catch { return null; }
}
