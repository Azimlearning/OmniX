import { NextRequest, NextResponse } from 'next/server';
import { createOwnerSession, isOwnerPassword, OWNER_SESSION_COOKIE, ownerPassword } from '@/lib/auth/owner';
import { callerOf, createThrottle } from '@/lib/auth/throttle';

const throttle = createThrottle({ max: 8 });
// Stops someone who sends a different made-up address with every guess.
const everyone = createThrottle({ max: 100 });

export async function POST(req: NextRequest) {
  const secret = ownerPassword();
  if (!secret) return NextResponse.json({ error: 'No owner password has been set on this server.' }, { status: 503 });

  const caller = callerOf(req.headers);
  const wait = throttle.wait(caller) || everyone.wait('all');
  if (wait) {
    return NextResponse.json({ error: `Too many wrong tries. Wait ${Math.ceil(wait / 60)} minutes, then try again.` }, { status: 429, headers: { 'Retry-After': String(wait) } });
  }

  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  if (!(await isOwnerPassword(body?.password, secret))) {
    throttle.fail(caller);
    everyone.fail('all');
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
