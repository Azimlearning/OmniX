import { NextRequest, NextResponse } from 'next/server';
import { jobRepository } from '@/lib/repository';
import { verifyWorkerCallback, type WorkerJobCallback } from '@/lib/jobs/callback';

function isCallback(value: unknown): value is WorkerJobCallback {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return candidate.version === 1
    && typeof candidate.jobId === 'string'
    && ['pending', 'running', 'done', 'failed'].includes(String(candidate.status))
    && (candidate.progress === undefined || (typeof candidate.progress === 'number' && candidate.progress >= 0 && candidate.progress <= 100))
    && (candidate.outputAssetKey === undefined || typeof candidate.outputAssetKey === 'string')
    && (candidate.provider === undefined || typeof candidate.provider === 'string')
    && (candidate.costEstimate === undefined || typeof candidate.costEstimate === 'number')
    && (candidate.error === undefined || typeof candidate.error === 'string');
}

// Internal-only completion endpoint for Cloud Run workers. Cloud Tasks authenticates the request to
// the worker; this HMAC separately authenticates the worker's callback to the public Vercel app.
export async function POST(req: NextRequest) {
  const secret = process.env.OMNIX_WORKER_SIGNING_SECRET;
  if (!secret) return NextResponse.json({ error: 'Worker callbacks are not configured' }, { status: 503 });

  let callback: unknown;
  try {
    callback = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const signature = req.headers.get('x-omnix-signature');
  if (!isCallback(callback) || !signature || !verifyWorkerCallback(callback, signature, secret)) {
    return NextResponse.json({ error: 'Invalid worker callback' }, { status: 401 });
  }

  const repository = jobRepository();
  const current = await repository.get(callback.jobId);
  if (!current) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  if (current.status === 'done' || current.status === 'failed') {
    return NextResponse.json({ job: current });
  }

  const job = await repository.updateStatus(callback.jobId, callback.status, {
    outputAssetKey: callback.outputAssetKey,
    provider: callback.provider,
    costEstimate: callback.costEstimate,
    error: callback.error,
    progress: callback.progress,
  });
  return NextResponse.json({ job });
}
