import { NextRequest, NextResponse } from 'next/server';
import { basename, join, resolve } from 'path';
import { homedir } from 'os';
import { jobRepository } from '@/lib/repository';
import { assetStore } from '@/lib/storage';

const WORKSPACE = resolve(process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace'));
// Prevent the production tracer from treating a user-created workspace file as a build dependency.
// This mirrors the existing MotionForge dynamic Node-only dependency boundary (ADR-016).
const readWorkspaceFile = (path: string) => (eval('require')('fs/promises') as typeof import('fs/promises')).readFile(path);

// Downloads are intentionally keyed by a ledger job id instead of a client-provided path. This keeps
// the workspace browser useful without turning the local server into an arbitrary-file reader.
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('jobId');
  const key = req.nextUrl.searchParams.get('key');

  // A completed conversion already gives its owner the opaque asset key.  Using it directly
  // avoids looking up a transient local SQLite job in a second serverless invocation (where the
  // job record may not exist), while jobId keeps the dashboard and older links working.
  if (key) {
    if (key.includes(':') || key.startsWith('/')) {
      return NextResponse.json({ error: 'Invalid asset key' }, { status: 400 });
    }
    const asset = await assetStore().get(key);
    if (!asset) return NextResponse.json({ error: 'Output file is no longer available' }, { status: 404 });
    const body = asset.data.buffer.slice(
      asset.data.byteOffset,
      asset.data.byteOffset + asset.data.byteLength,
    ) as ArrayBuffer;
    return new NextResponse(body, {
      headers: {
        'Content-Type': asset.contentType,
        'Content-Disposition': `attachment; filename="${basename(key).replace(/"/g, '')}"`,
      },
    });
  }

  if (!id) return NextResponse.json({ error: 'jobId or key is required' }, { status: 400 });

  const job = await jobRepository().get(id);
  if (!job?.output_path) return NextResponse.json({ error: 'Output not found' }, { status: 404 });

  // New jobs store a logical Blob/local asset key. Absolute paths are a legacy compatibility branch
  // for outputs created before the storage migration.
  if (!job.output_path.includes(':') && !job.output_path.startsWith('/')) {
    const asset = await assetStore().get(job.output_path);
    if (!asset) return NextResponse.json({ error: 'Output file is no longer available' }, { status: 404 });
    const body = asset.data.buffer.slice(
      asset.data.byteOffset,
      asset.data.byteOffset + asset.data.byteLength,
    ) as ArrayBuffer;
    return new NextResponse(body, {
      headers: {
        'Content-Type': asset.contentType,
        'Content-Disposition': `attachment; filename="${basename(job.output_path).replace(/"/g, '')}"`,
      },
    });
  }

  const output = resolve(/* turbopackIgnore: true */ job.output_path);
  if (output !== WORKSPACE && !output.startsWith(`${WORKSPACE}\\`) && !output.startsWith(`${WORKSPACE}/`)) {
    return NextResponse.json({ error: 'Output is outside the OmniX workspace' }, { status: 403 });
  }

  try {
    const data = await readWorkspaceFile(output);
    return new NextResponse(data, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${basename(output).replace(/"/g, '')}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Output file is no longer available' }, { status: 404 });
  }
}
