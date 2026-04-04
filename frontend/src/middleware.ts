import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const DASHBOARD_PREFIX = '/dashboard';
const AUTH_PREFIX = '/auth';
const LOGIN_URL = '/auth/login';

/**
 * Next.js Edge Middleware for route protection.
 *
 * - Unauthenticated requests to /dashboard/* are redirected to /auth/login.
 * - Authenticated requests to /auth/* are redirected to /dashboard.
 *
 * Authentication is determined by the presence of the `access_token` HTTP-only
 * cookie set by the backend. The middleware does NOT validate the token signature
 * — the backend API will reject invalid/expired tokens and the dashboard layout
 * handles that case.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessToken = request.cookies.get('access_token');
  const isAuthenticated = Boolean(accessToken?.value);

  // Protect /dashboard routes
  if (pathname.startsWith(DASHBOARD_PREFIX) && !isAuthenticated) {
    const loginUrl = new URL(LOGIN_URL, request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect authenticated users away from auth pages
  if (pathname.startsWith(AUTH_PREFIX) && isAuthenticated) {
    return NextResponse.redirect(new URL(DASHBOARD_PREFIX, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimisation)
     * - favicon.ico
     * - public folder assets (svg, png, jpg, jpeg, gif, webp)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
