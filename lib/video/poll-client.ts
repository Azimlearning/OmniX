// Browser side of job polling, shared by the video and face tools.
export interface JobRow {
  id: string;
  status: string;
  output_path: string | null;
  error: string | null;
  provider: string | null;
  cost_estimate: number | null;
}

// An HTML error page (413, 500, a proxy) must not surface as a JSON parse error.
export async function readJson(res: Response): Promise<any> {
  try {
    return await res.json();
  } catch {
    return { error: res.status === 413 ? 'The file is too large to upload.' : `The server returned an error (${res.status}).` };
  }
}

/** A hosted server answers with the finished job. A local one answers with a job number to wait for. */
export function settleJob(data: { job?: JobRow; jobId?: string }, options: Parameters<typeof pollJob>[1]): Promise<JobRow> {
  return data.job ? Promise.resolve(data.job) : pollJob(`/api/jobs/${data.jobId}`, options);
}

const MAX_CONSECUTIVE_ERRORS = 30;

// Resolves with the finished job (done or failed). Rejects when the job does not exist, contact is
// lost for good, or the signal aborts (the page was left).
export async function pollJob(
  url: string,
  {
    signal,
    onProgress,
    intervalMs = 1000,
    fetchFn = fetch,
  }: { signal?: AbortSignal; onProgress?: (pct: number | null) => void; intervalMs?: number; fetchFn?: typeof fetch } = {}
): Promise<JobRow> {
  let errors = 0;
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
    signal?.throwIfAborted();
    let res: Response;
    let data: any;
    try {
      res = await fetchFn(url, { signal });
      data = await readJson(res);
    } catch (error) {
      signal?.throwIfAborted();
      if (++errors >= MAX_CONSECUTIVE_ERRORS) throw error;
      continue;
    }
    if (res.status === 404) throw new Error(data.error ?? 'Job not found');
    if (!res.ok || !data.job) {
      if (++errors >= MAX_CONSECUTIVE_ERRORS) throw new Error(data.error ?? 'Could not read the job status.');
      continue;
    }
    errors = 0;
    onProgress?.(data.progress);
    if (data.job.status === 'done' || data.job.status === 'failed') return data.job;
  }
}
