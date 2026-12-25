import { NextResponse, type NextRequest } from 'next/server';
import { hasValidSession, unauthorizedResponse } from '@/lib/session';

/** Sends signed-out visitors to the login page. Each API route also checks the session itself. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const signedIn = hasValidSession(request);

  if (pathname === '/login') {
    return signedIn ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next();
  }
  if (signedIn || pathname === '/api/session') return NextResponse.next();
  if (pathname.startsWith('/api/')) return unauthorizedResponse();

  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
