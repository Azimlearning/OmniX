import { NextResponse } from 'next/server';
import { isVisitor, visitorAiOpen } from '@/lib/visitor';

export const dynamic = 'force-dynamic';

/** Tells the pages who is looking at them. It decides what to show, never what is allowed. */
export async function GET() {
  const visitor = await isVisitor();
  return NextResponse.json({ visitor, ai: !visitor || visitorAiOpen() }, { headers: { 'Cache-Control': 'no-store' } });
}
