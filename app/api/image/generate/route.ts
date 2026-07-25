import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { jobRepository } from '@/lib/repository';
import { runChain, filterChainByForce } from '@/lib/providers/router';
import { generateImageChain } from '@/config/providers';
import { assetStore } from '@/lib/storage';

export async function POST(req: NextRequest) {
  let body: { prompt?: string; force?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { prompt } = body;
  if (!prompt) {
    return NextResponse.json({ error: 'prompt is required' }, { status: 400 });
  }
  // "Use unrestricted" toggle (P3.5/ADR-017): force:'gpu' routes to the rented Cloud-GPU lane,
  // skipping the managed APIs. Omitted → default managed-first chain, byte-for-byte unchanged.
  if (body.force !== undefined && body.force !== 'gpu' && body.force !== 'local') {
    return NextResponse.json({ error: "force must be 'gpu' or 'local' when provided" }, { status: 400 });
  }
  const force = body.force as 'gpu' | 'local' | undefined;

  const jobs = jobRepository();
  const job = await jobs.create({ module: 'image', type: 'generate', requestJson: { prompt, force: force ?? null } });
  try {
    await jobs.updateStatus(job.id, 'running');
    const result = await runChain(filterChainByForce(generateImageChain, force), { prompt });

    const output = await assetStore().put({
      key: `image/generated-${job.id}-${randomUUID()}.png`,
      data: result.data,
      contentType: 'image/png',
    });

    const done = await jobs.updateStatus(job.id, 'done', {
      outputAssetKey: output.key,
      provider: result.provider,
      costEstimate: result.costEstimate,
    });
    // Inline the bytes too (not just output_path) so the UI can preview the result immediately —
    // unlike PDF outputs, an image result is only useful in this tool if you can actually see it.
    return NextResponse.json({ job: done, imageBase64: result.data.toString('base64') });
  } catch (err) {
    const failed = await jobs.updateStatus(job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
