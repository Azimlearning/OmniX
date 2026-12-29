'use client';

import { useEffect, useRef, useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { ReorderableFileList } from '@/components/tools/ReorderableFileList';
import { pollJob, readJson, type JobRow } from '@/lib/video/poll-client';
import { DownloadLink } from '@/components/video/DownloadLink';

interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'number';
  defaultValue?: string;
  optional?: boolean;
}
interface FileFieldConfig {
  name: string;
  label: string;
  accept?: string;
  multiple?: boolean;
  minFiles?: number;
  /** Shows drag-to-reorder cards — used where clip/file order matters (e.g. Join Clips). */
  reorderable?: boolean;
}

export function FileOpSection({
  title,
  endpoint,
  fileFields,
  fields = [],
  outputHint,
}: {
  title: string;
  endpoint: string;
  fileFields: FileFieldConfig[];
  fields?: FieldConfig[];
  outputHint?: string;
}) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const [filesByField, setFilesByField] = useState<Record<string, File[]>>({});
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? '']))
  );
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<JobRow | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Stop polling when the page is left.
  useEffect(() => () => abortRef.current?.abort(), []);

  async function handleSubmit() {
    for (const ff of fileFields) {
      const list = filesByField[ff.name] ?? [];
      const min = ff.minFiles ?? 1;
      if (list.length < min) {
        setStatus(`Select ${min > 1 ? `at least ${min} files` : 'a file'} for: ${ff.label}`);
        return;
      }
    }
    for (const f of fields) {
      if (!f.optional && !fieldValues[f.name]?.trim()) {
        setStatus(`Fill in: ${f.label}`);
        return;
      }
    }
    setIsRunning(true);
    setStatus('Uploading…');
    setProgress(null);
    setResult(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const formData = new FormData();
      for (const ff of fileFields) {
        (filesByField[ff.name] ?? []).forEach((file) => formData.append(ff.name, file));
      }
      for (const f of fields) {
        if (fieldValues[f.name]?.trim()) formData.append(f.name, fieldValues[f.name]);
      }
      const res = await fetch(endpoint, { method: 'POST', body: formData });
      const data = await readJson(res);
      if (!res.ok) {
        setStatus(`Failed: ${data.error ?? data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus('Processing…');
      const job = await pollJob(`/api/video/jobs/${data.jobId}`, { signal: controller.signal, onProgress: setProgress });
      setResult(job);
      setStatus(job.status === 'done' ? 'Done.' : `Failed: ${job.error ?? 'unknown error'}`);
    } catch (err) {
      if (!controller.signal.aborted) setStatus(`Failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">{title}</h2>
      {outputHint && <p className="text-xs text-gray-500">{outputHint}</p>}
      {fileFields.map((ff) => (
        <div key={ff.name}>
          <label className="block text-sm font-medium">{ff.label}</label>
          <Dropzone
            accept={ff.accept}
            multiple={ff.multiple}
            disabled={isRunning}
            onFilesSelected={(files) => setFilesByField((s) => ({ ...s, [ff.name]: files }))}
          >
            {ff.reorderable && ff.multiple ? (
              <ReorderableFileList
                files={filesByField[ff.name] ?? []}
                onReorder={(files) => setFilesByField((s) => ({ ...s, [ff.name]: files }))}
                disabled={isRunning}
                label="Order"
                hint="Drag to reorder — clips join from top to bottom."
              />
            ) : (
              (filesByField[ff.name]?.length ?? 0) > 0 && (
                <p className="text-xs text-gray-500">
                  Selected: {filesByField[ff.name]!.map((f) => f.name).join(', ')}
                </p>
              )
            )}
          </Dropzone>
        </div>
      ))}
      {fields.map((f) => (
        <div key={f.name}>
          <label htmlFor={`${slug}-${f.name}`} className="block text-sm font-medium">{f.label}</label>
          <input
            id={`${slug}-${f.name}`}
            type={f.type ?? 'text'}
            className="w-full border p-2"
            value={fieldValues[f.name] ?? ''}
            onChange={(e) => setFieldValues((v) => ({ ...v, [f.name]: e.target.value }))}
          />
        </div>
      ))}
      <button onClick={handleSubmit} disabled={isRunning}>
        {isRunning ? 'Processing…' : title}
      </button>
      {progress != null && isRunning && (
        <div className="w-full bg-gray-200 rounded h-2 overflow-hidden">
          <div className="bg-blue-600 h-2" style={{ width: `${progress}%` }} />
        </div>
      )}
      <p className="text-sm">{status}</p>
      {result?.status === 'done' && <DownloadLink jobId={result.id} />}
      {result?.output_path && (
        <p className="text-xs text-gray-500">
          Saved to: {result.output_path}
          {result.provider ? ` · ${result.provider}` : ''}
          {result.cost_estimate ? ` · est. $${result.cost_estimate.toFixed(4)}` : ''}
        </p>
      )}
    </section>
  );
}
