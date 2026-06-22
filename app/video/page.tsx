'use client';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';

export default function VideoEditorPage() {
  return (
    <main className="p-8 space-y-10 max-w-2xl">
      <h1 className="text-2xl font-semibold">Video Editor</h1>
      <p className="text-xs text-gray-500">
        Local FFmpeg processing (runs as a background job — watch the progress bar) plus cloud AI
        captions and generation. Outputs are written to <code>~/OmniX/workspace/video/</code>.
      </p>

      <Link
        href="/video/editor"
        className="block border rounded p-4 hover:bg-gray-50 space-y-1"
      >
        <span className="block font-medium">Open the timeline editor →</span>
        <span className="block text-xs text-gray-500">
          Multi-track editing — layers, trim, text overlays, transitions. Projects autosave locally.
        </span>
      </Link>

      <FileOpSection
        title="Trim"
        endpoint="/api/video/trim"
        fileFields={[{ name: 'file', label: 'Video', accept: 'video/*' }]}
        fields={[
          { name: 'start', label: 'Start (seconds)', type: 'number', defaultValue: '0' },
          { name: 'duration', label: 'Duration (seconds)', type: 'number', defaultValue: '5' },
        ]}
      />
      <FileOpSection
        title="Transcode to MP4 (H.264)"
        endpoint="/api/video/transcode"
        fileFields={[{ name: 'file', label: 'Video', accept: 'video/*' }]}
        fields={[
          { name: 'crf', label: 'Quality CRF (0-51, lower = better, optional)', type: 'number', optional: true },
          { name: 'preset', label: 'Preset (e.g. fast, slow — optional)', optional: true },
        ]}
      />
      <FileOpSection
        title="Extract Audio (MP3)"
        endpoint="/api/video/extract-audio"
        fileFields={[{ name: 'file', label: 'Video', accept: 'video/*' }]}
      />
      <FileOpSection
        title="Concatenate clips"
        endpoint="/api/video/concat"
        fileFields={[{ name: 'files', label: 'Videos (2+, same codec/size)', accept: 'video/*', multiple: true, minFiles: 2 }]}
        outputHint="Clips must share codec/resolution for the fast stream-copy join."
      />
      <FileOpSection
        title="Burn-in Subtitles"
        endpoint="/api/video/burn-subtitles"
        fileFields={[
          { name: 'file', label: 'Video', accept: 'video/*' },
          { name: 'subtitles', label: 'Subtitles (.srt/.vtt)', accept: '.srt,.vtt,.ass' },
        ]}
      />
      <FileOpSection
        title="Auto-captions (transcribe → .srt)"
        endpoint="/api/video/transcribe"
        fileFields={[{ name: 'file', label: 'Audio or video', accept: 'audio/*,video/*' }]}
        outputHint="Uses OpenAI Whisper. The .srt output can be fed into Burn-in Subtitles."
      />

      <GenerateSection />
      <MotionForgeSection />
    </main>
  );
}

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
}

interface JobRow {
  status: string;
  output_path: string | null;
  error: string | null;
  provider: string | null;
  cost_estimate: number | null;
}

function FileOpSection({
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
  const [filesByField, setFilesByField] = useState<Record<string, FileList | null>>({});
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
      const list = filesByField[ff.name];
      const min = ff.minFiles ?? 1;
      if (!list || list.length < min) {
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
        Array.from(filesByField[ff.name]!).forEach((file) => formData.append(ff.name, file));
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
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-medium">{title}</h2>
      {outputHint && <p className="text-xs text-gray-500">{outputHint}</p>}
      {fileFields.map((ff) => (
        <div key={ff.name}>
          <label className="block text-sm font-medium">{ff.label}</label>
          <input
            type="file"
            accept={ff.accept}
            multiple={ff.multiple}
            onChange={(e) => setFilesByField((s) => ({ ...s, [ff.name]: e.target.files }))}
          />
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
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={isRunning}
      >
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

function MotionForgeSection() {
  const [text, setText] = useState('Hello OmniX');
  const [durationInFrames, setDurationInFrames] = useState('60');
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<JobRow | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  async function handleSubmit() {
    if (!text.trim()) {
      setStatus('Enter text to animate.');
      return;
    }
    setIsRunning(true);
    setStatus('Rendering frames (headless browser)…');
    setProgress(0);
    setResult(null);
    try {
      const res = await fetch('/api/video/motionforge-render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, durationInFrames: Number(durationInFrames) || 60 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsRunning(false);
        setStatus(`Failed: ${data.error ?? 'unknown error'}`);
        return;
      }
      pollRef.current = setInterval(async () => {
        const r = await fetch(`/api/video/jobs/${data.jobId}`);
        const d = await r.json();
        if (!r.ok) return;
        setProgress(d.progress);
        if (d.job.status === 'done' || d.job.status === 'failed') {
          if (pollRef.current) clearInterval(pollRef.current);
          setIsRunning(false);
          setResult(d.job);
          setStatus(d.job.status === 'done' ? 'Done.' : `Failed: ${d.job.error ?? 'unknown error'}`);
        }
      }, 1000);
    } catch (err) {
      setIsRunning(false);
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return (
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-medium">MotionForge Kinetic Typography (server render)</h2>
      <p className="text-xs text-gray-500">
        Renders one MotionForge effect headlessly (Playwright screenshots each frame, FFmpeg
        assembles the MP4). MVP: KineticTypography only — durationInFrames capped at 600 (~20s at 30fps).
      </p>
      <label htmlFor="mf-text" className="block text-sm font-medium">Text</label>
      <input
        id="mf-text"
        className="w-full border p-2"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <label htmlFor="mf-frames" className="block text-sm font-medium">Duration (frames @ 30fps)</label>
      <input
        id="mf-frames"
        type="number"
        className="w-full border p-2"
        value={durationInFrames}
        onChange={(e) => setDurationInFrames(e.target.value)}
      />
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={isRunning}
      >
        {isRunning ? 'Rendering…' : 'Render'}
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
        </p>
      )}
    </section>
  );
}

function GenerateSection() {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [status, setStatus] = useState('');
  const [result, setResult] = useState<JobRow | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  async function handleSubmit() {
    if (!prompt.trim()) {
      setStatus('Enter a prompt.');
      return;
    }
    setIsRunning(true);
    setStatus('Submitting to fal.ai…');
    setResult(null);
    try {
      const res = await fetch('/api/video/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, imageUrl: imageUrl.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsRunning(false);
        setStatus(`Failed: ${data.error ?? 'unknown error'}`);
        return;
      }
      setStatus('Generating (this can take minutes)…');
      pollRef.current = setInterval(async () => {
        const r = await fetch(`/api/video/jobs/${data.jobId}`);
        const d = await r.json();
        if (!r.ok) return;
        if (d.job.status === 'done' || d.job.status === 'failed') {
          if (pollRef.current) clearInterval(pollRef.current);
          setIsRunning(false);
          setResult(d.job);
          setStatus(d.job.status === 'done' ? 'Done.' : `Failed: ${d.job.error ?? 'unknown error'}`);
        }
      }, 2000);
    } catch (err) {
      setIsRunning(false);
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return (
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-medium">Generate Video (AI)</h2>
      <p className="text-xs text-gray-500">
        Text→video via fal.ai. Add a public image URL for image→video. Requires <code>FAL_KEY</code>.
      </p>
      <label htmlFor="gen-prompt" className="block text-sm font-medium">Prompt</label>
      <textarea
        id="gen-prompt"
        className="w-full border p-2"
        rows={3}
        placeholder="A drone shot flying over a misty forest at sunrise"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />
      <label htmlFor="gen-img" className="block text-sm font-medium">Source image URL (optional)</label>
      <input
        id="gen-img"
        className="w-full border p-2"
        placeholder="https://…/image.png"
        value={imageUrl}
        onChange={(e) => setImageUrl(e.target.value)}
      />
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={isRunning}
      >
        {isRunning ? 'Generating…' : 'Generate'}
      </button>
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
