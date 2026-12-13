import 'server-only';

// Set explicitly per deployment. Do not derive it from request Host/forwarded headers.
export function trackMateSiteOrigin(): string | null {
  const configured = process.env.TRACKMATE_SITE_ORIGIN;
  if (!configured) return null;
  try {
    const url = new URL(configured);
    const local = process.env.VERCEL !== '1' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return (url.protocol === 'https:' || (local && url.protocol === 'http:')) && configured === url.origin
      ? url.origin : null;
  } catch { return null; }
}
