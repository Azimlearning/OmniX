import { upload } from '@vercel/blob/client';
import { stagedKey } from './staged';

// Hosted functions refuse request bodies over 4.5 MB, so anything near that goes to storage first.
const FORM_LIMIT = 4 * 1024 * 1024;

export interface ToolResponse {
  job?: { id: string; output_path: string | null; error: string | null; provider: string | null; cost_estimate: number | null };
  error?: string;
  [extra: string]: unknown;
}

async function readResponse(response: Response): Promise<ToolResponse> {
  // A proxy or a crashed server answers with an HTML page. Say so instead of "Unexpected token <".
  const data = (await response.json().catch(() => null)) as ToolResponse | null;
  if (response.status === 413) throw new Error('Those files are too large to send. Try fewer or smaller ones.');
  if (response.status === 401) throw new Error('You have been signed out. Sign in again, then retry.');
  if (!data) throw new Error(`OmniX did not answer properly (code ${response.status}). Try again in a moment.`);
  if (!response.ok) throw new Error(data.error ?? data.job?.error ?? 'Something went wrong. Try again.');
  return data;
}

async function canStage(): Promise<boolean> {
  const response = await fetch('/api/pdf/upload').catch(() => null);
  if (!response?.ok) return false;
  return Boolean(((await response.json().catch(() => ({}))) as { direct?: boolean }).direct);
}

/** Which fields to send by way of storage: the biggest first, until the rest fits in one request. */
export function fieldsToStage(sizes: Map<string, number>, limit = FORM_LIMIT): Set<string> {
  let rest = [...sizes.values()].reduce((total, size) => total + size, 0);
  const staged = new Set<string>();
  // Whole fields, so files under one field keep their order. Small ones such as a private key stay
  // in the request and never touch storage.
  for (const [field, size] of [...sizes].sort((a, b) => b[1] - a[1])) {
    if (rest <= limit) break;
    staged.add(field);
    rest -= size;
  }
  return staged;
}

async function stage(form: FormData, fields: Set<string>, onStatus: (status: string) => void): Promise<FormData> {
  const next = new FormData();
  const total = [...form].filter(([field, value]) => fields.has(field) && typeof value !== 'string').length;
  let index = 0;
  for (const [field, value] of form) {
    if (typeof value === 'string' || !fields.has(field)) {
      next.append(field, value);
      continue;
    }
    index += 1;
    const position = total > 1 ? ` ${index} of ${total}` : '';
    const blob = await upload(stagedKey(value.name), value, {
      access: 'private',
      handleUploadUrl: '/api/pdf/upload',
      multipart: true,
      onUploadProgress: ({ percentage }) => onStatus(`Uploading${position} (${Math.round(percentage)}%)…`),
    });
    next.append(`${field}Key`, blob.pathname);
  }
  return next;
}

/** Sends a tool's form and returns the server's answer, or throws an error worth showing. */
export async function runPdfTool(endpoint: string, form: FormData, onStatus: (status: string) => void = () => {}): Promise<ToolResponse> {
  const sizes = new Map<string, number>();
  for (const [field, value] of form) if (typeof value !== 'string') sizes.set(field, (sizes.get(field) ?? 0) + value.size);
  const large = fieldsToStage(sizes);
  const body = large.size && (await canStage()) ? await stage(form, large, onStatus) : form;
  onStatus('Brewing…');
  let response: Response;
  try {
    response = await fetch(endpoint, { method: 'POST', body });
  } catch {
    throw new Error('OmniX could not be reached. Check your connection and try again.');
  }
  return readResponse(response);
}
