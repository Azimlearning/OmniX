import { NextRequest, NextResponse } from 'next/server';
import { callerOf } from '@/lib/auth/throttle';
import { CALLER_HEADER, publicMode, visitorRefusal } from '@/lib/visitor';
import { OWNER_SESSION_COOKIE, ownerPassword, verifyOwnerSession } from '@/lib/auth/owner';

// These check who is calling themselves.
const PUBLIC_PATHS = new Set(['/login', '/api/auth/login', '/api/internal/jobs/callback', '/api/internal/cleanup']);

function signIn(request: NextRequest) {
  const login = new URL('/login', request.url);
  if (request.nextUrl.pathname !== '/') login.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(login);
}

// This is intentionally a small, single-owner gate rather than a user/account system. Hosted
// deployments fail closed when the password is absent; local development remains open by default.
export async function proxy(request: NextRequest) {
  const password = ownerPassword();
  const { pathname } = request.nextUrl;

  if (publicMode()) {
    const owner = Boolean(password) && (await verifyOwnerSession(request.cookies.get(OWNER_SESSION_COOKIE)?.value, password!));
    if (!owner && !PUBLIC_PATHS.has(pathname)) {
      if (pathname === '/dashboard') return signIn(request);
      const refusal = visitorRefusal(request.method, request.nextUrl, callerOf(request.headers));
      if (refusal) return NextResponse.json({ error: refusal.error }, { status: refusal.status });
    }
    const headers = new Headers(request.headers);
    headers.set(CALLER_HEADER, owner ? 'owner' : 'visitor');
    return NextResponse.next({ request: { headers } });
  }

  if (!password) {
    return process.env.VERCEL === '1'
      ? new NextResponse('OmniX owner access has not been configured.', { status: 503 })
      // Nothing to sign in to, so the sign-in page would be a dead end.
      : pathname === '/login' ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next();
  }

  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();
  if (await verifyOwnerSession(request.cookies.get(OWNER_SESSION_COOKIE)?.value, password)) return NextResponse.next();
  return pathname.startsWith('/api/') ? NextResponse.json({ error: 'Owner sign-in required' }, { status: 401 }) : signIn(request);
}

export const config = {
  // The logo files are shown on the sign-in page and in link previews, so they are never gated.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|opengraph-image.png|manifest.webmanifest|brand/).*)'],
};
