'use client';

import { useEffect, useRef, useState } from 'react';

interface JobRow {
  status: string;
  output_path: string | null;
  error: string | null;
  provider: string | null;
  cost_estimate: number | null;
}

export function MotionForgeSection() {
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
    <section className="tool-panel space-y-3">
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
      <button onClick={handleSubmit} disabled={isRunning}>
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
