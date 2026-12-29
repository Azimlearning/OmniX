import { NextRequest, NextResponse } from 'next/server';
import { compileContinuation, compileSeedancePrompt, planSeedanceSequence } from '@/lib/seedance/director';

const filled = (...values: unknown[]) => values.every((v) => typeof v === 'string' && v.trim());

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
  if (!body || typeof body !== 'object') return bad('Invalid JSON body');
  if (body.references !== undefined && !Array.isArray(body.references)) return bad('references must be a list');

  if (body.mode === 'sequence') {
    if (!filled(body.title, body.intent, body.subject) || !Array.isArray(body.beats) || !body.beats.length || !filled(...body.beats)) {
      return bad('title, intent, subject, and at least one beat are required');
    }
    return NextResponse.json(planSeedanceSequence(body));
  }
  if (body.mode === 'continuation') {
    if (!filled(body.observedEnding, body.nextAction, body.endpoint)) return bad('observedEnding, nextAction, and endpoint are required');
    return NextResponse.json({ prompt: compileContinuation(body) });
  }
  if (!filled(body.intent, body.subject, body.action, body.endpoint)) return bad('intent, subject, action, and endpoint are required');
  // A blank optional field falls back to the default wording instead of printing "Camera: .".
  const { camera, lighting, sound } = body;
  return NextResponse.json({
    prompt: compileSeedancePrompt({ ...body, camera: camera || undefined, lighting: lighting || undefined, sound: sound || undefined }),
  });
}
