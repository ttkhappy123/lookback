import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Routes that require authentication
const protectedRoutes = ['/record', '/review', '/calendar', '/entry', '/rollups'];

// Routes that should redirect to /record if already authenticated
const authRoutes = ['/login'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check for auth token in cookies (set by client-side)
  // Note: For full auth, you'd want to verify the token server-side
  // This is a basic client-side check; real auth happens in API calls

  // For now, we'll let client-side handle redirects
  // This middleware is a placeholder for future server-side auth checks

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
