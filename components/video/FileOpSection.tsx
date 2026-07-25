'use client';

import { useEffect, useRef, useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { ReorderableFileList } from '@/components/tools/ReorderableFileList';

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

interface JobRow {
  status: string;
  output_path: string | null;
  error: string | null;
  provider: string | null;
  cost_estimate: number | null;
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
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  function poll(jobId: string) {
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/video/jobs/${jobId}`);
        const data = await res.json();
        if (!res.ok) return;
        setProgress(data.progress);
        if (data.job.status === 'done' || data.job.status === 'failed') {
          if (pollRef.current) clearInterval(pollRef.current);
          setIsRunning(false);
          setResult(data.job);
          setStatus(data.job.status === 'done' ? 'Done.' : `Failed: ${data.job.error ?? 'unknown error'}`);
        }
      } catch {
        /* transient — keep polling */
      }
    }, 1000);
  }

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
    try {
      const formData = new FormData();
      for (const ff of fileFields) {
        (filesByField[ff.name] ?? []).forEach((file) => formData.append(ff.name, file));
      }
      for (const f of fields) {
        if (fieldValues[f.name]?.trim()) formData.append(f.name, fieldValues[f.name]);
      }
      const res = await fetch(endpoint, { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setIsRunning(false);
        setStatus(`Failed: ${data.error ?? data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus('Processing…');
      poll(data.jobId);
    } catch (err) {
      setIsRunning(false);
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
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
