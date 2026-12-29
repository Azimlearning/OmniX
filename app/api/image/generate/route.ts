import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { jobRepository } from '@/lib/repository';
import { apiCallLedger } from '@/lib/repository/ledger';
import { runChain, filterChainByForce } from '@/lib/providers/router';
import { generateImageChain } from '@/config/providers';
import { assetStore } from '@/lib/storage';
import { badRequest, detectImage, readPrompt } from '../_shared';

export async function POST(req: NextRequest) {
  let body: { prompt?: unknown; force?: unknown } | null;
  try {
    body = await req.json();
  } catch {
    return badRequest('Invalid JSON body');
  }

  const read = readPrompt(body?.prompt);
  if ('error' in read) return badRequest(read.error);
  const { prompt } = read;
  // "Use unrestricted" toggle (P3.5/ADR-017): force:'gpu' routes to the rented Cloud-GPU lane,
  // skipping the managed APIs. Omitted → default managed-first chain, byte-for-byte unchanged.
  if (body?.force !== undefined && body.force !== 'gpu' && body.force !== 'local') {
    return badRequest("force must be 'gpu' or 'local' when provided");
  }
  const force = body?.force as 'gpu' | 'local' | undefined;

  const jobs = jobRepository();
  const job = await jobs.create({ module: 'image', type: 'generate', requestJson: { prompt, force: force ?? null } });
  try {
    await jobs.updateStatus(job.id, 'running');
    const result = await runChain(
      filterChainByForce(generateImageChain, force),
      { prompt },
      { onAttempt: apiCallLedger(job.id, 'image.generate') }
    );

    const type = await detectImage(result.data);
    if (!type) throw new Error(`${result.provider} returned data that is not a PNG, JPEG or WebP image`);
    const output = await assetStore().put({
      key: `image/generated-${job.id}-${randomUUID()}.${type.ext}`,
      data: result.data,
      contentType: type.mimeType,
    });

    const done = await jobs.updateStatus(job.id, 'done', {
      outputAssetKey: output.key,
      provider: result.provider,
      costEstimate: result.costEstimate,
    });
    // Inline the bytes too (not just output_path) so the UI can preview the result immediately —
    // unlike PDF outputs, an image result is only useful in this tool if you can actually see it.
    return NextResponse.json({ job: done, imageBase64: result.data.toString('base64'), mimeType: type.mimeType });
  } catch (err) {
    const failed = await jobs.updateStatus(job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
