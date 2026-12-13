import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isAdminSlug, ownerPasswordSession } from '@/lib/admin/server';

const headers = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie' };

export async function GET() {
  const slug = process.env.TRACKMATE_ADMIN_PATH;
  if (!slug || !isAdminSlug(slug)) return new Response(null, { status: 404, headers });
  try {
    if (!(await ownerPasswordSession(await createServerSupabaseClient()))) return new Response(null, { status: 404, headers });
    return Response.json({ path: `/${slug}` }, { headers });
  } catch {
    return new Response(null, { status: 404, headers });
  }
}
