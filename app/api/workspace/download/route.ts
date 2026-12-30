import { NextRequest, NextResponse } from 'next/server';
import { basename, resolve, sep } from 'path';
import { db } from '@/lib/db/client';
import { getJob } from '@/lib/db/jobs';
import { jobRepository } from '@/lib/repository';
import { assetStore, assertAssetKey } from '@/lib/storage';
import { downloadResponse } from '@/lib/storage/files';
import { largeDownloadUrl } from '@/lib/storage/private-download';
import { workspaceDir } from '@/lib/video/workspace';

// Prevent the production tracer from treating a user-created workspace file as a build dependency.
// This mirrors the existing MotionForge dynamic Node-only dependency boundary (ADR-016).
const readWorkspaceFile = (path: string) => (eval('require')('fs/promises') as typeof import('fs/promises')).readFile(path);

const gone = () => NextResponse.json({ error: 'That file is no longer available. Run the tool again.' }, { status: 404 });

async function sendAsset(key: string) {
  try {
    assertAssetKey(key);
  } catch {
    return NextResponse.json({ error: 'Invalid file reference' }, { status: 400 });
  }
  const direct = await largeDownloadUrl(key);
  if (direct) return NextResponse.redirect(direct);
  const asset = await assetStore().get(key);
  return asset ? downloadResponse(asset.data, basename(key), asset.contentType) : gone();
}

const isAssetKey = (value: string) => !value.includes(':') && !value.startsWith('/');

// Downloads are keyed by a job, or by the opaque key a finished job returned, never by a path the
// browser chooses. The key form also works when a second server instance has no record of the job.
export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get('key');
  if (key) return isAssetKey(key) ? sendAsset(key) : NextResponse.json({ error: 'Invalid file reference' }, { status: 400 });

  const id = req.nextUrl.searchParams.get('jobId');
  if (!id) return NextResponse.json({ error: 'jobId or key is required' }, { status: 400 });

  // FFmpeg jobs run inside this process and are always recorded in local SQLite.
  const job = (await jobRepository().get(id)) ?? getJob(db, id);
  if (!job?.output_path) return gone();
  if (isAssetKey(job.output_path)) return sendAsset(job.output_path);

  const output = resolve(/* turbopackIgnore: true */ job.output_path);
  if (!output.startsWith(`${resolve(/* turbopackIgnore: true */ workspaceDir())}${sep}`)) {
    return NextResponse.json({ error: 'That file is outside the OmniX workspace' }, { status: 403 });
  }
  try {
    return downloadResponse(await readWorkspaceFile(output), basename(output));
  } catch {
    return gone();
  }
}
