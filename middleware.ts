import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const pathname = request.nextUrl.pathname;
  let user: any = null;

  // 1. Check live Supabase Auth session
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (supabaseUrl) {
    try {
      const supabase = createServerClient(
        supabaseUrl,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
        {
          cookies: {
            getAll() {
              return request.cookies.getAll();
            },
            setAll(cookiesToSet: Array<{ name: string; value: string; options?: any }>) {
              cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
              response = NextResponse.next({ request });
              cookiesToSet.forEach(({ name, value, options }) =>
                response.cookies.set(name, value, options)
              );
            },
          },
        }
      );

      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        user = data.user;
      }
    } catch {}
  }

  // 2. Determine admin status — ONLY via server-controlled app_metadata or user_metadata role
  // Never based on email string matching or insecure headers
  const isAdmin = Boolean(
    user && (
      user.app_metadata?.role === 'admin' ||
      user.app_metadata?.is_admin === true ||
      user.user_metadata?.role === 'admin'
    )
  );

  // 3. STRICT ADMIN ISOLATION GUARD:
  // If user IS an admin and tries to access consumer routes ('/', '/slicer', '/orders/*', '/profile'), force redirect to /admin/dashboard
  const consumerRoutes = ['/', '/slicer', '/orders', '/profile'];
  const isConsumerRoute = consumerRoutes.some((route) => route === '/' ? pathname === '/' : pathname.startsWith(route));

  if (isAdmin && isConsumerRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/dashboard';
    return NextResponse.redirect(url);
  }

  // 4. STRICT NON-ADMIN GUARD FOR ADMIN ROUTES (/admin/* & /api/admin/*)
  const isAdminRoute = pathname.startsWith('/admin') || pathname.startsWith('/api/admin');

  if (isAdminRoute) {
    if (!user) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Unauthorized: Admin authentication required.' }, { status: 401 });
      }
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('redirect', pathname);
      return NextResponse.redirect(url);
    }

    if (!isAdmin) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Forbidden: Admin privilege required.' }, { status: 403 });
      }
      const url = request.nextUrl.clone();
      url.pathname = '/slicer';
      return NextResponse.redirect(url);
    }
  }

  // 5. Standard Protected Route Guard for Unauthenticated Users (/slicer, /orders, /profile)
  const protectedRoutes = ['/slicer', '/orders', '/profile'];
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route));

  if (isProtectedRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }

  // 6. Redirect authenticated users away from /login
  if (pathname === '/login' && user) {
    const url = request.nextUrl.clone();
    const redirectParam = request.nextUrl.searchParams.get('redirect');
    const targetPath = redirectParam || (isAdmin ? '/admin/dashboard' : '/slicer');
    url.pathname = targetPath;
    url.searchParams.delete('redirect');
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ['/', '/slicer/:path*', '/orders/:path*', '/admin/:path*', '/api/admin/:path*', '/profile/:path*', '/login'],
};
