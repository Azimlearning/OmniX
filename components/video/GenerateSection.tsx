'use client';

import { useEffect, useRef, useState } from 'react';

interface JobRow {
  status: string;
  output_path: string | null;
  error: string | null;
  provider: string | null;
  cost_estimate: number | null;
}

export function GenerateSection() {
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
    <section className="tool-panel space-y-3">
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
      <button onClick={handleSubmit} disabled={isRunning}>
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
