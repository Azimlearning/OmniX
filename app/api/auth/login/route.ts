import { NextRequest, NextResponse } from 'next/server';
import { createOwnerSession, OWNER_SESSION_COOKIE, ownerPassword } from '@/lib/auth/owner';

export async function POST(req: NextRequest) {
  const secret = ownerPassword();
  if (!secret) return NextResponse.json({ error: 'Owner access is not configured' }, { status: 503 });

  let body: { password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  if (body.password !== secret) return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });

  const session = await createOwnerSession(secret);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_SESSION_COOKIE, session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: session.maxAge,
  });
  return response;
}
