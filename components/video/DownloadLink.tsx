import type { JobRow } from '@/lib/video/poll-client';

/** A stored file has a key. A file on this computer's own disk is asked for by its job instead. */
export function jobFileHref(job: Pick<JobRow, 'id' | 'output_path'>): string {
  const path = job.output_path ?? '';
  const isKey = path !== '' && !path.includes(':') && !path.startsWith('/');
  return `/api/workspace/download?${isKey ? `key=${encodeURIComponent(path)}` : `jobId=${encodeURIComponent(job.id)}`}`;
}

export function DownloadLink({ job }: { job: Pick<JobRow, 'id' | 'output_path'> }) {
  return <a className="result-link" href={jobFileHref(job)} download>Download result</a>;
}
