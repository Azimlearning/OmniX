'use client';

import { useCallback, useState } from 'react';
import { rememberJob } from '@/lib/home/visitor-history';
import { runPdfTool, type ToolResponse } from '@/lib/pdf/client';

interface RunState {
  status: string;
  failed: boolean;
  outputKey: string;
}

const IDLE: RunState = { status: '', failed: false, outputKey: '' };

/** What every PDF tool screen shares: sending the form, saying what is going on, and the result. */
export function useToolRun() {
  const [state, setState] = useState(IDLE);
  const [busy, setBusy] = useState(false);

  const reset = useCallback((status = '') => setState({ ...IDLE, status }), []);
  const fail = useCallback((status: string) => setState({ ...IDLE, status, failed: true }), []);

  const run = useCallback(async (endpoint: string, form: FormData, done = 'Batch ready.'): Promise<ToolResponse | null> => {
    setBusy(true);
    try {
      const data = await runPdfTool(endpoint, form, (status) => setState({ ...IDLE, status }));
      setState({ status: done, failed: false, outputKey: data.job?.output_path ?? '' });
      if (data.job?.output_path) rememberJob('pdf', endpoint.split('/').pop()!, data.job.output_path);
      return data;
    } catch (error) {
      setState({ ...IDLE, status: error instanceof Error ? error.message : String(error), failed: true });
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  return { ...state, busy, run, reset, fail };
}

export const downloadHref = (key: string) => `/api/workspace/download?key=${encodeURIComponent(key)}`;

export function ToolResult({ status, failed, outputKey, label = 'Download result' }: Pick<RunState, 'status' | 'failed' | 'outputKey'> & { label?: string }) {
  return (
    <div className="space-y-2">
      <p className="tool-status" data-tone={failed ? 'error' : undefined} role={failed ? 'alert' : 'status'}>{status}</p>
      {outputKey && (
        <>
          <a href={downloadHref(outputKey)} className="result-link" download>{label}</a>
          <p className="tool-note">{outputKey.split('/').pop()}</p>
        </>
      )}
    </div>
  );
}
