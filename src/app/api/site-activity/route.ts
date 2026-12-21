import { createHmac } from 'node:crypto';
import { type NextRequest } from 'next/server';
import { activityPath, signedInPage } from '@/lib/admin/activity';
import { adminService } from '@/lib/admin/server';
import { createRateLimiter } from '@/lib/rate-limit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { trackMateSiteOrigin } from '@/lib/supabase/site-origin';

const response = (status: number, extra: Record<string, string> = {}) =>
  new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...extra } });
const MAX_BODY_BYTES = 256;

// A browser sends one view per page plus a presence ping every five minutes,
// so this is far above normal use for one address.
const perAddress = createRateLimiter({ windowMs: 60_000, max: 60 });
// Ceiling on new visitor rows per instance per day, so a flood cannot grow the
// table without limit. Visits on rows already counted still go through.
const MAX_NEW_VISITORS_PER_DAY = 5000;
const MAX_TRACKED_VISITORS = 20000;
const trackedVisitors = new Set<string>();
let trackedDay = '';
let newVisitorsToday = 0;

function clientAddress(request: NextRequest): string {
  return (
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

async function smallJson(request: NextRequest): Promise<unknown> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > MAX_BODY_BYTES) { await reader.cancel(); return null; }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

export async function POST(request: NextRequest) {
  const limit = perAddress(clientAddress(request));
  if (!limit.allowed) return response(429, { 'Retry-After': String(limit.retryAfterSeconds) });

  // Keep previews and deployments without explicit configuration inert.
  const secret = process.env.TRACKMATE_ANALYTICS_SECRET;
  if (process.env.NEXT_PUBLIC_TRACKMATE_ANALYTICS !== 'true' || !secret || secret.length < 32) return response(204);
  const origin = trackMateSiteOrigin();
  if (!origin || request.headers.get('origin') !== origin ||
      request.headers.get('sec-fetch-site') === 'cross-site') return response(403);
  if (request.headers.get('dnt') === '1' || request.headers.get('sec-gpc') === '1') return response(204);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return response(415);

  let body: unknown;
  try { body = await smallJson(request); } catch { return response(400); }
  if (!body || typeof body !== 'object' || !('path' in body) || !('view' in body) || !('browser' in body)) return response(400);
  const path = activityPath(body.path);
  if (!path || typeof body.view !== 'boolean' || typeof body.browser !== 'string' ||
      !/^[a-f0-9]{32}$/.test(body.browser)) return response(400);
  if (!body.view && !signedInPage(path)) return response(204);

  try {
    // Never trust an account ID supplied by a browser. Only the verified auth session can establish presence.
    let userId = null;
    if (signedInPage(path)) {
      const { data, error } = await (await createServerSupabaseClient()).auth.getUser();
      if (error || !data.user) return response(204);
      userId = data.user.id;
    }
    const service = adminService();
    if (!service) return response(503);
    const day = new Date().toISOString().slice(0, 10);
    const hash = createHmac('sha256', secret).update(`${day}:${body.browser}`).digest('hex');
    if (trackedDay !== day) { trackedDay = day; newVisitorsToday = 0; trackedVisitors.clear(); }
    const seen = trackedVisitors.has(hash);
    if (!seen && newVisitorsToday >= MAX_NEW_VISITORS_PER_DAY) {
      // Past today's ceiling: keep presence for signed-in accounts, skip the new row.
      const { error } = await service.rpc('trackmate_record_activity', {
        p_path: null, p_visitor: null, p_user_id: userId,
      });
      return response(error ? 503 : 204);
    }
    if (!seen) {
      if (trackedVisitors.size >= MAX_TRACKED_VISITORS) trackedVisitors.clear();
      trackedVisitors.add(hash);
      newVisitorsToday += 1;
    }
    const { error } = await service.rpc('trackmate_record_activity', {
      p_path: body.view ? path : null, p_visitor: body.view ? hash : null, p_user_id: userId,
    });
    if (error) return response(503);
    return response(204);
  } catch {
    return response(503);
  }
}
