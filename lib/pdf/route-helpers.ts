import { NextRequest, NextResponse } from 'next/server';
import { BoasInputError, baseName, zipFiles, type BoasPdfFile } from '@/lib/boas-pdf';
import { jobRepository } from '@/lib/repository';
import { assetStore, assertAssetKey } from '@/lib/storage';
import { contentTypeFor, safeFileName } from '@/lib/storage/files';
import { isVisitor, ownedKey } from '@/lib/visitor';
import { STAGED_PREFIX, stagedFileName } from './staged';

const MAX_BATCH_FILES = 20;

export interface OutputFile {
  name: string;
  data: Buffer;
}

export interface Upload {
  name: string;
  read: () => Promise<BoasPdfFile>;
}

/** Thrown while reading a form: the request itself is wrong, so nothing is recorded as a job. */
export class BadRequest extends Error {}

export function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

export function replaceExtension(inputName: string, extension: string): string {
  return `${baseName(inputName)}.${extension}`;
}

export function text(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === 'string' ? value.trim() : '';
}

/** Reads a number field. An empty field means the fallback, and a typed 0 stays 0. */
export function number(form: FormData, field: string, label: string, rule: { min: number; max: number; fallback?: number; integer?: boolean }): number {
  const raw = text(form, field);
  const value = raw === '' ? rule.fallback : Number(raw);
  if (value === undefined || !Number.isFinite(value) || value < rule.min || value > rule.max || (rule.integer && !Number.isInteger(value))) {
    throw new BadRequest(`${label} must be a ${rule.integer ? 'whole ' : ''}number from ${rule.min} to ${rule.max}.`);
  }
  return value;
}

/**
 * The files sent under `field`. Small ones arrive in the form itself. Large ones on a hosted
 * install go from the browser straight to storage, and the form carries their keys instead.
 */
export function uploads(form: FormData, field = 'file'): Upload[] {
  const sent = form.getAll(field).filter((value): value is File => typeof value !== 'string' && value.size > 0);
  const staged = form.getAll(`${field}Key`).filter((value): value is string => typeof value === 'string' && value !== '');
  return [
    ...sent.map((file) => {
      const name = safeFileName(file.name);
      return { name, read: async () => ({ name, buffer: Buffer.from(await file.arrayBuffer()), mimeType: file.type || undefined }) };
    }),
    ...staged.map((key) => {
      if (!key.startsWith(STAGED_PREFIX)) throw new BadRequest('An uploaded file could not be found. Upload it again.');
      const name = safeFileName(stagedFileName(key));
      return {
        name,
        read: async () => {
          assertAssetKey(key);
          const asset = await assetStore().get(key);
          if (!asset) throw new BoasInputError(`${name} is no longer available. Upload it again.`);
          return { name, buffer: asset.data, mimeType: asset.contentType };
        },
      };
    }),
  ];
}

export function oneUpload(form: FormData, field: string, missing: string): Upload {
  const [upload] = uploads(form, field);
  if (!upload) throw new BadRequest(missing);
  return upload;
}

async function discardStaged(form: FormData) {
  const keys = [...form].flatMap(([field, value]) => (field.endsWith('Key') && typeof value === 'string' && value.startsWith(STAGED_PREFIX) ? [value] : []));
  await Promise.allSettled(keys.map(async (key) => {
    assertAssetKey(key);
    await assetStore().remove(key);
  }));
}

/** A POST handler for a form with uploads. Files staged in storage are gone once it has answered. */
export function formRoute(handle: (form: FormData) => Promise<Response>) {
  return async function POST(req: NextRequest): Promise<Response> {
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return badRequest('The upload could not be read. The files may be too large: try fewer or smaller ones.');
    }
    try {
      return await handle(form);
    } catch (error) {
      if (error instanceof BadRequest) return badRequest(error.message);
      throw error;
    } finally {
      await discardStaged(form);
    }
  };
}

/**
 * Runs one PDF operation as a job in the ledger. The work returns the files it made (stored for
 * download, zipped when there are several) and any extra fields for the response.
 */
export async function runPdfJob(
  type: string,
  work: (jobId: string) => Promise<{ files?: OutputFile[]; zipName?: string; provider?: string; costEstimate?: number; body?: Record<string, unknown> }>,
): Promise<NextResponse> {
  const jobs = jobRepository();
  const job = await jobs.create({ module: 'pdf', type });
  try {
    await jobs.updateStatus(job.id, 'running');
    const { files = [], zipName, provider = 'boas-pdf', costEstimate, body } = await work(job.id);
    let outputAssetKey: string | undefined;
    if (files.length) {
      const output = files.length === 1 && !zipName ? files[0] : { name: zipName ?? `${type}.zip`, data: await zipFiles(files) };
      const name = safeFileName(output.name);
      outputAssetKey = await ownedKey(`pdf/${type}/${job.id}/${name}`);
      await assetStore().put({ key: outputAssetKey, data: output.data, contentType: contentTypeFor(name), access: 'private' });
    }
    const done = await jobs.updateStatus(job.id, 'done', { outputAssetKey, provider, costEstimate });
    return NextResponse.json({ job: done, ...body });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const failed = await jobs.updateStatus(job.id, 'failed', { error: message });
    if (error instanceof BoasInputError) return NextResponse.json({ job: failed, error: message }, { status: 422 });
    console.error(`PDF ${type} failed`, error);
    // The details are for the owner's ledger and the server log. A visitor can do nothing with them.
    if (await isVisitor()) return NextResponse.json({ error: 'Something went wrong on our side. Try again in a minute, or try another file.' }, { status: 500 });
    return NextResponse.json({ job: failed, error: message }, { status: 500 });
  }
}

export interface PdfTool {
  /** job.type in the ledger, also the storage folder, e.g. 'convert-to-word'. */
  type: string;
  /** Rewrites "report.pdf" into the name of the result. Leave out to keep the name. */
  outputName?: (inputName: string) => string;
  /** File endings this tool reads. Defaults to PDF. */
  accepts?: RegExp;
  /** One result, or several named files for operations such as PDF to image. */
  convert: (file: BoasPdfFile) => Promise<Buffer | OutputFile[]>;
}

async function convertEach(form: FormData, tool: PdfTool) {
  const files = uploads(form);
  if (!files.length) throw new BadRequest('Choose at least one file.');
  if (files.length > MAX_BATCH_FILES) throw new BadRequest(`Choose up to ${MAX_BATCH_FILES} files at a time.`);
  const wrong = files.find((file) => !(tool.accepts ?? /\.pdf$/i).test(file.name));
  if (wrong) throw new BadRequest(`${wrong.name} is not a type of file this tool can read.`);

  return runPdfJob(tool.type, async () => {
    const outputs: OutputFile[] = [];
    let several = false;
    // One at a time: large documents side by side would run a small server out of memory.
    for (const upload of files) {
      try {
        const result = await tool.convert(await upload.read());
        if (Array.isArray(result)) {
          several ||= result.length > 1;
          outputs.push(...result);
        } else {
          outputs.push({ name: tool.outputName?.(upload.name) ?? upload.name, data: result });
        }
      } catch (error) {
        // In a batch, say which file stopped it.
        if (error instanceof BoasInputError && files.length > 1) throw new BoasInputError(`${upload.name}: ${error.message}`);
        throw error;
      }
    }
    return { files: outputs, zipName: several && files.length === 1 ? `${baseName(files[0].name)}-${tool.type}.zip` : undefined };
  });
}

/** The POST handler for a tool that turns each uploaded file into a result of its own. */
export function pdfRoute(tool: PdfTool | ((form: FormData) => PdfTool | Promise<PdfTool>)) {
  return formRoute(async (form) => convertEach(form, typeof tool === 'function' ? await tool(form) : tool));
}
