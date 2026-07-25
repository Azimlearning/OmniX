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
      : NextResponse.next();
  }

  if (PUBLIC_PATHS.has(request.nextUrl.pathname)) return NextResponse.next();
  if (await verifyOwnerSession(request.cookies.get(OWNER_SESSION_COOKIE)?.value, password)) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Owner sign-in required' }, { status: 401 });
  }
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
