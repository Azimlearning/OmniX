import JSZip from 'jszip';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { createJob, updateJobStatus } from '@/lib/db/jobs';
import { assetStore, assertAssetKey } from '@/lib/storage';
import type { BoasPdfFile } from '@/lib/boas-pdf';
import { BoasCapabilityError } from '@/lib/boas-pdf';

const MAX_BATCH_FILES = 20;

// A Request body can only be read once. Routes that need to inspect an extra field (e.g. an "ocr"
// checkbox) before calling handleBatchConversion must parse the form themselves — this shared
// parser keeps the "Invalid form data" 400 response consistent with every other route.
export async function parseUploadForm(req: NextRequest): Promise<FormData | NextResponse> {
  try {
    return await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }
}

export function replaceExtension(inputName: string, newExt: string): string {
  const dot = inputName.lastIndexOf('.');
  const base = dot === -1 ? inputName : inputName.slice(0, dot);
  return `${base}.${newExt}`;
}

function dedupeName(name: string, seen: Map<string, number>): string {
  const count = seen.get(name) ?? 0;
  seen.set(name, count + 1);
  if (count === 0) return name;
  const dot = name.lastIndexOf('.');
  return dot === -1 ? `${name}-${count}` : `${name.slice(0, dot)}-${count}${name.slice(dot)}`;
}

interface BatchConversionOptions {
  /** job.type in the ledger, also used as the output storage folder — e.g. 'convert-to-word'. */
  jobType: string;
  fileFieldName?: string;
  outputContentType: string;
  /** Rewrite an input filename ("report.pdf") into the output filename ("report.docx"). */
  outputName: (inputName: string) => string;
  convertOne: (file: BoasPdfFile) => Promise<Buffer>;
  maxFiles?: number;
}

type InputFile = { name: string; buffer: Buffer; mimeType?: string };

async function convertBatchFiles(files: InputFile[], opts: BatchConversionOptions) {
  if (files.length === 0) {
    return NextResponse.json({ error: 'Provide at least one file' }, { status: 400 });
  }
  const maxFiles = opts.maxFiles ?? MAX_BATCH_FILES;
  if (files.length > maxFiles) {
    return NextResponse.json({ error: `Convert up to ${maxFiles} files at a time` }, { status: 400 });
  }

  const job = createJob(db, { module: 'pdf', type: opts.jobType });
  try {
    updateJobStatus(db, job.id, 'running');

    const outputs: { name: string; buffer: Buffer }[] = [];
    for (const file of files) {
      const converted = await opts.convertOne(file);
      outputs.push({ name: opts.outputName(file.name), buffer: converted });
    }

    const store = assetStore();
    let key: string;
    let contentType: string;

    if (outputs.length === 1) {
      contentType = opts.outputContentType;
      key = `pdf/${opts.jobType}/${job.id}/${outputs[0].name}`;
      await store.put({ key, data: outputs[0].buffer, contentType, access: 'private' });
    } else {
      const zip = new JSZip();
      const seen = new Map<string, number>();
      for (const out of outputs) zip.file(dedupeName(out.name, seen), out.buffer);
      const zipped = await zip.generateAsync({ type: 'nodebuffer' });
      contentType = 'application/zip';
      key = `pdf/${opts.jobType}/${job.id}/${opts.jobType}-batch.zip`;
      await store.put({ key, data: zipped, contentType, access: 'private' });
    }

    const done = updateJobStatus(db, job.id, 'done', { output_path: key, provider: 'boas-pdf' });
    return NextResponse.json({ job: done });
  } catch (err) {
    const failed = updateJobStatus(db, job.id, 'failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ job: failed }, { status: err instanceof BoasCapabilityError ? 501 : 502 });
  }
}

// Shared body for every Boas-backed "convert each uploaded file independently" route (word,
// PowerPoint, Excel, Markdown, OCR, compress, rotate, watermark, ...). Multiple files run through
// convertOne one at a time and are zipped together; a single file is stored as-is. Output always
// goes through assetStore() (Blob in production, local disk in dev) so the result is downloadable
// via /api/workspace/download?jobId=... in both environments — see ADR-027.
export async function handleBatchConversion(formData: FormData, opts: BatchConversionOptions) {
  const files = formData.getAll(opts.fileFieldName ?? 'file').filter((f): f is File => f instanceof File);
  return convertBatchFiles(
    await Promise.all(files.map(async (file) => ({ name: file.name, buffer: Buffer.from(await file.arrayBuffer()), mimeType: file.type || undefined }))),
    opts,
  );
}

export async function handleBatchBlobConversion(
  assetKeys: unknown[],
  inputPrefix: string,
  opts: BatchConversionOptions,
) {
  if (!assetKeys.every((key): key is string => typeof key === 'string' && key.startsWith(inputPrefix))) {
    return NextResponse.json({ error: 'Invalid PDF conversion input' }, { status: 400 });
  }
  const store = assetStore();
  try {
    const files = await Promise.all(assetKeys.map(async (key) => {
      assertAssetKey(key);
      const asset = await store.get(key);
      if (!asset || asset.contentType !== 'application/pdf') throw new Error('A selected PDF upload is unavailable');
      const uploadedName = key.slice(inputPrefix.length);
      const name = uploadedName.replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i, '');
      return { name, buffer: asset.data, mimeType: asset.contentType };
    }));
    return await convertBatchFiles(files, opts);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status: 422 });
  } finally {
    await Promise.allSettled(assetKeys.filter((key): key is string => typeof key === 'string').map((key) => store.remove(key)));
  }
}
