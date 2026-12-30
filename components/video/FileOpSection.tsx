'use client';

import { useEffect, useRef, useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { ReorderableFileList } from '@/components/tools/ReorderableFileList';
import { rememberJob } from '@/lib/home/visitor-history';
import { VIDEO_IN_BROWSER } from '@/lib/site';
import { readJson, settleJob, type JobRow } from '@/lib/video/poll-client';
import { BrowserResult, type MadeFile } from '@/components/video/BrowserResult';
import { DownloadLink } from '@/components/video/DownloadLink';

interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'select';
  /** For type 'select': the value sent and what the person reads. */
  options?: Array<{ value: string; label: string }>;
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

type BrowserTool = 'trim' | 'transcode' | 'extract-audio' | 'concat' | 'burn-subtitles';

async function runHere(tool: BrowserTool, files: Record<string, File[]>, values: Record<string, string>, run: { signal: AbortSignal; onProgress: (percent: number) => void }): Promise<MadeFile> {
  const media = await import('@/lib/video/browser/media');
  const file = files.file?.[0];
  if (tool === 'trim') return media.trim(file, Number(values.start), Number(values.duration), run);
  if (tool === 'transcode') return media.toMp4(file, values.crf, run);
  if (tool === 'extract-audio') return media.extractAudio(file, run);
  if (tool === 'concat') return media.joinClips(files.files, run);
  return media.addSubtitles(file, files.subtitles[0], run);
}

export function FileOpSection({
  title,
  endpoint,
  fileFields,
  fields = [],
  outputHint,
  jobType,
}: {
  title: string;
  endpoint: string;
  fileFields: FileFieldConfig[];
  fields?: FieldConfig[];
  outputHint?: string;
  /** What the job is called in the ledger. On a hosted site it also picks the in-browser version. */
  jobType: BrowserTool | 'transcribe';
}) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const [filesByField, setFilesByField] = useState<Record<string, File[]>>({});
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? '']))
  );
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<JobRow | null>(null);
  const [made, setMade] = useState<MadeFile | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Stop polling when the page is left.
  useEffect(() => () => abortRef.current?.abort(), []);

  // A result belongs to the files and settings that made it, so any change takes the old one away.
  function clearResult() {
    setResult(null);
    setMade(null);
    setStatus('');
  }

  function changeFiles(name: string, files: File[]) {
    setFilesByField((current) => ({ ...current, [name]: files }));
    clearResult();
  }

  function changeValue(name: string, value: string) {
    setFieldValues((current) => ({ ...current, [name]: value }));
    clearResult();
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
    setProgress(null);
    setResult(null);
    setMade(null);
    const controller = new AbortController();
    abortRef.current = controller;
    const run = { signal: controller.signal, onProgress: setProgress };
    try {
      if (VIDEO_IN_BROWSER && jobType !== 'transcribe') {
        setStatus('Working in your browser. Keep this tab open.');
        setMade(await runHere(jobType, filesByField, fieldValues, run));
        rememberJob('video', jobType);
        setStatus('Done.');
        return;
      }
      const formData = new FormData();
      for (const ff of fileFields) {
        for (const file of filesByField[ff.name] ?? []) {
          if (!VIDEO_IN_BROWSER) {
            formData.append(ff.name, file);
            continue;
          }
          setStatus('Getting the speech out of your clip…');
          formData.append(ff.name, await (await import('@/lib/video/browser/media')).speechAudio(file, run));
          setProgress(null);
        }
      }
      for (const f of fields) {
        if (fieldValues[f.name]?.trim()) formData.append(f.name, fieldValues[f.name]);
      }
      setStatus('Uploading…');
      const res = await fetch(endpoint, { method: 'POST', body: formData });
      const data = await readJson(res);
      if (!res.ok) {
        setStatus(`Failed: ${data.error ?? data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus('Processing…');
      const job = await settleJob(data, run);
      setResult(job);
      if (job.status === 'done') rememberJob('video', jobType, job.output_path);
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
          <p className="field-label">{ff.label}</p>
          <Dropzone
            label={ff.multiple ? 'Select files' : 'Select file'}
            hint={ff.multiple ? 'or drop them here' : 'or drop it here'}
            accept={ff.accept}
            multiple={ff.multiple}
            disabled={isRunning}
            onFilesSelected={(files) => changeFiles(ff.name, ff.multiple ? [...(filesByField[ff.name] ?? []), ...files] : files)}
          >
            {ff.reorderable && ff.multiple ? (
              <ReorderableFileList
                files={filesByField[ff.name] ?? []}
                onReorder={(files) => changeFiles(ff.name, files)}
                onRemove={(file) => changeFiles(ff.name, (filesByField[ff.name] ?? []).filter((entry) => entry !== file))}
                disabled={isRunning}
                label="Order"
                hint="Drag to reorder. The first clip plays first."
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
      {fields.length > 0 && <div className="space-y-3" data-tour="tool-fields">{fields.map((f) => (
        <div key={f.name}>
          <label htmlFor={`${slug}-${f.name}`} className="block text-sm font-medium">{f.label}</label>
          {f.type === 'select' ? (
            <select id={`${slug}-${f.name}`} className="w-full border p-2" value={fieldValues[f.name] ?? ''} onChange={(e) => changeValue(f.name, e.target.value)}>
              {f.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          ) : (
            <input
              id={`${slug}-${f.name}`}
              type={f.type ?? 'text'}
              className="w-full border p-2"
              value={fieldValues[f.name] ?? ''}
              step={f.type === 'number' ? 'any' : undefined}
              min={f.type === 'number' ? 0 : undefined}
              onChange={(e) => changeValue(f.name, e.target.value)}
            />
          )}
        </div>
      ))}</div>}
      <button type="button" data-tour="tool-run" onClick={handleSubmit} disabled={isRunning}>
        {isRunning ? 'Processing…' : title}
      </button>
      {progress != null && isRunning && (
        <div className="w-full bg-gray-200 rounded h-2 overflow-hidden">
          <div className="bg-blue-600 h-2" style={{ width: `${progress}%` }} />
        </div>
      )}
      <p className="tool-status" role="status">{status}</p>
      {made && <BrowserResult file={made} />}
      {result?.status === 'done' && <DownloadLink job={result} />}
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
