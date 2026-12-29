'use client';

import { useEffect, useRef, useState } from 'react';
import { pollJob, readJson, type JobRow } from '@/lib/video/poll-client';
import { DownloadLink } from '@/components/video/DownloadLink';

export function MotionForgeSection() {
  const [text, setText] = useState('Hello OmniX');
  const [durationInFrames, setDurationInFrames] = useState('60');
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<JobRow | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Stop polling when the page is left.
  useEffect(() => () => abortRef.current?.abort(), []);

  async function handleSubmit() {
    if (!text.trim()) {
      setStatus('Enter text to animate.');
      return;
    }
    setIsRunning(true);
    setStatus('Rendering frames (headless browser)…');
    setProgress(0);
    setResult(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch('/api/video/motionforge-render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, durationInFrames: Number(durationInFrames) }),
      });
      const data = await readJson(res);
      if (!res.ok) {
        setStatus(`Failed: ${data.error ?? 'unknown error'}`);
        return;
      }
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
      <h2 className="text-lg font-medium">MotionForge Kinetic Typography (server render)</h2>
      <p className="text-xs text-gray-500">
        Renders one MotionForge effect headlessly (Playwright screenshots each frame, FFmpeg
        assembles the MP4). Kinetic typography only for now. Up to 600 frames (about 20 s at 30 fps).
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
      <button onClick={handleSubmit} disabled={isRunning}>
        {isRunning ? 'Rendering…' : 'Render'}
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
        </p>
      )}
    </section>
  );
}
