import type { Job } from '@/lib/db/jobs';
import { PUBLIC_SITE } from '@/lib/site';

// A public site keeps no list of what a visitor did. Their own browser remembers it instead.
const KEY = 'omnix.history';
const MOST = 60;
const FILES_LAST_MS = 24 * 60 * 60 * 1000;

export function visitorHistory(now = Date.now()): Job[] {
  try {
    const jobs = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Job[];
    // The server removes visitors' files after a day, so an older one is no longer offered.
    return jobs.map((job) => (now - Date.parse(job.created_at) > FILES_LAST_MS ? { ...job, output_path: null } : job));
  } catch {
    return [];
  }
}

export function rememberJob(module: Job['module'], type: string, key?: string | null): void {
  if (!PUBLIC_SITE) return;
  const at = new Date().toISOString();
  const job: Job = { id: crypto.randomUUID(), module, type, status: 'done', input_path: null, output_path: key ?? null, provider: null, cost_estimate: null, error: null, created_at: at, updated_at: at };
  try {
    localStorage.setItem(KEY, JSON.stringify([job, ...visitorHistory()].slice(0, MOST)));
  } catch {
    // Private windows may refuse storage. The tool still worked.
  }
}
