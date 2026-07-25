import { NextRequest, NextResponse } from 'next/server';
import { compileContinuation, compileSeedancePrompt, planSeedanceSequence } from '@/lib/seedance/director';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.mode === 'sequence') return NextResponse.json(planSeedanceSequence(body));
    if (body.mode === 'continuation') return NextResponse.json({ prompt: compileContinuation(body) });
    if (!body.intent || !body.subject || !body.action || !body.endpoint) {
      return NextResponse.json({ error: 'intent, subject, action, and endpoint are required' }, { status: 400 });
    }
    return NextResponse.json({ prompt: compileSeedancePrompt(body) });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
}
