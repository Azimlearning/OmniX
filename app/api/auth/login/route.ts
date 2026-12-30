import { NextRequest, NextResponse } from 'next/server';
import { createOwnerSession, isOwnerPassword, OWNER_SESSION_COOKIE, ownerPassword } from '@/lib/auth/owner';
import { createThrottle } from '@/lib/auth/throttle';

const throttle = createThrottle();

export async function POST(req: NextRequest) {
  const secret = ownerPassword();
  if (!secret) return NextResponse.json({ error: 'No owner password has been set on this server.' }, { status: 503 });

  const caller = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  const wait = throttle.wait(caller);
  if (wait) {
    return NextResponse.json({ error: `Too many wrong tries. Wait ${Math.ceil(wait / 60)} minutes, then try again.` }, { status: 429, headers: { 'Retry-After': String(wait) } });
  }

  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  if (!(await isOwnerPassword(body?.password, secret))) {
    throttle.fail(caller);
    return NextResponse.json({ error: 'That password is not right.' }, { status: 401 });
  }
  throttle.succeed(caller);

  const session = await createOwnerSession(secret);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_SESSION_COOKIE, session.value, {
    httpOnly: true,
    secure: req.nextUrl.protocol === 'https:' || process.env.VERCEL === '1',
    sameSite: 'lax',
    path: '/',
    maxAge: session.maxAge,
  });
  return response;
}
