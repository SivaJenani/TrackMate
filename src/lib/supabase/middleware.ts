import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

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

  // Demo mode has no real session but always behaves as a signed-in user, so the
  // same routing rules apply: the landing page is not for them.
  if (process.env.NEXT_PUBLIC_DISABLE_AUTH === 'true') {
    if (pathname === '/') return redirectTo('/dashboard');
    if (pathname.startsWith('/auth') && !pathname.startsWith('/auth/callback')) {
      return redirectTo('/dashboard');
    }
    return supabaseResponse;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl === 'your-supabase-project-url') {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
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

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (!user && isProtected) {
    return redirectTo('/auth/login');
  }

  // Signed in: the landing page is not for them either.
  if (user && pathname === '/') {
    return redirectTo('/dashboard');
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
