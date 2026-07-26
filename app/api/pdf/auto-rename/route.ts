import JSZip from 'jszip';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { suggestPdfFileName } from '@/lib/boas-pdf';
import { parseUploadForm } from '@/lib/pdf/route-helpers';
import { assetStore } from '@/lib/storage';

function dedupeName(name: string, seen: Map<string, number>) {
  const count = seen.get(name) ?? 0;
  seen.set(name, count + 1);
  if (count === 0) return name;
  const dot = name.lastIndexOf('.');
  return dot === -1 ? `${name}-${count}` : `${name.slice(0, dot)}-${count}${name.slice(dot)}`;
}

export async function POST(req: NextRequest) {
  const formData = await parseUploadForm(req);
  if (formData instanceof NextResponse) return formData;

  const files = formData.getAll('file').filter((file): file is File => file instanceof File);
  if (!files.length) return NextResponse.json({ error: 'Provide at least one PDF file.' }, { status: 400 });
  if (files.length > 20) return NextResponse.json({ error: 'Rename up to 20 PDFs at a time.' }, { status: 400 });

  const job = createJob(db, { module: 'pdf', type: 'auto-rename' });
  try {
    updateJobStatus(db, job.id, 'running');
    const outputs: { name: string; buffer: Buffer }[] = [];
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const name = await suggestPdfFileName({ name: file.name, buffer, mimeType: file.type || undefined });
      outputs.push({ name, buffer });
    }

    const store = assetStore();
    let key: string;
    if (outputs.length === 1) {
      key = `pdf/auto-rename/${job.id}/${outputs[0].name}`;
      await store.put({ key, data: outputs[0].buffer, contentType: 'application/pdf', access: 'private' });
    } else {
      const zip = new JSZip();
      const seen = new Map<string, number>();
      for (const output of outputs) zip.file(dedupeName(output.name, seen), output.buffer);
      key = `pdf/auto-rename/${job.id}/auto-renamed-pdfs.zip`;
      await store.put({ key, data: Buffer.from(await zip.generateAsync({ type: 'nodebuffer' })), contentType: 'application/zip', access: 'private' });
    }

    const done = updateJobStatus(db, job.id, 'done', { output_path: key, provider: 'boas-pdf' });
    return NextResponse.json({ job: done });
  } catch (error) {
    const failed = updateJobStatus(db, job.id, 'failed', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ job: failed }, { status: 502 });
  }
}
