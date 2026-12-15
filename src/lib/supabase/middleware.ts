import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { supabaseConfig } from './config';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/tasks',
  '/goals',
  '/habits',
  '/calendar',
  '/notifications',
  '/profile',
  '/settings',
];

const NO_STORE = "private, no-cache, no-store, max-age=0, must-revalidate";

export async function updateSession(request: NextRequest) {
  const response = await handleSession(request);
  response.headers.set("Cache-Control", NO_STORE);
  return response;
}

async function handleSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const pathname = request.nextUrl.pathname;
  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    return NextResponse.redirect(url);
  };

  if (pathname === '/') return supabaseResponse;

  const config = supabaseConfig();
  const isApi = pathname.startsWith('/api/');
  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  if (!config) {
    if (isApi) return NextResponse.json({ error: "Authentication is unavailable" }, { status: 503 });
    if (isProtected || pathname === '/auth/callback') return redirectTo('/auth/login');
    return supabaseResponse;
  }

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isApi) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!user && isProtected) {
    return redirectTo('/auth/login');
  }

  if (
    user &&
    pathname.startsWith('/auth') &&
    !pathname.startsWith('/auth/callback')
  ) {
    return redirectTo('/dashboard');
  }

  return supabaseResponse;
}
