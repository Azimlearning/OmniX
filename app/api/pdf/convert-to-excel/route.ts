import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { createStirlingClient } from '@/lib/stirling/client';
import { env } from '@/config/env';

const WORKSPACE = process.env.OMNIX_WORKSPACE_DIR ?? join(homedir(), 'OmniX', 'workspace');

// Table extraction (Tabula) per page, one sheet per detected table — not a generic PDF->Excel
// converter. A PDF with no tabular structure legitimately produces a near-empty workbook.
export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'Provide a PDF file' }, { status: 400 });
  }
  const pageNumbers = (formData.get('pageNumbers') as string | null)?.trim() || 'all';

  const job = createJob(db, { module: 'pdf', type: 'convert-to-excel' });
  try {
    updateJobStatus(db, job.id, 'running');
    const buffer = Buffer.from(await file.arrayBuffer());
    const stirling = createStirlingClient({ baseUrl: env.stirlingBaseUrl() });
    const converted = await stirling.convertToExcel({ name: file.name, buffer }, pageNumbers);

    const outDir = join(WORKSPACE, 'pdf');
    await mkdir(outDir, { recursive: true });
    const outPath = join(outDir, `converted-${job.id}.xlsx`);
    await writeFile(outPath, converted);

    const done = updateJobStatus(db, job.id, 'done', { output_path: outPath, provider: 'stirling-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
