import { NextRequest, NextResponse } from 'next/server';
import { OWNER_SESSION_COOKIE, ownerPassword, verifyOwnerSession } from '@/lib/auth/owner';

const PUBLIC_PATHS = new Set(['/login', '/api/auth/login', '/api/internal/jobs/callback']);

// This is intentionally a small, single-owner gate rather than a user/account system. Hosted
// deployments fail closed when the password is absent; local development remains open by default.
export async function proxy(request: NextRequest) {
  const password = ownerPassword();
  if (!password) {
    return process.env.VERCEL === '1'
      ? new NextResponse('OmniX owner access has not been configured.', { status: 503 })
      // Nothing to sign in to, so the sign-in page would be a dead end.
      : request.nextUrl.pathname === '/login' ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next();
  }

  if (PUBLIC_PATHS.has(request.nextUrl.pathname)) return NextResponse.next();
  if (await verifyOwnerSession(request.cookies.get(OWNER_SESSION_COOKIE)?.value, password)) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Owner sign-in required' }, { status: 401 });
  }
  const login = new URL('/login', request.url);
  if (request.nextUrl.pathname !== '/') login.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
