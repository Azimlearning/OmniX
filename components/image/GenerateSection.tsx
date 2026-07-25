'use client';

import { useState } from 'react';

export function GenerateSection() {
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [unrestricted, setUnrestricted] = useState(false);

  async function handleSubmit() {
    if (!prompt.trim()) {
      setStatus('Enter a prompt.');
      return;
    }
    setIsLoading(true);
    setStatus('Generating…');
    setImageBase64('');
    setOutputPath('');
    try {
      const res = await fetch('/api/image/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // force:'gpu' routes to the rented Cloud-GPU lane (open-weight models) instead of the
        // managed APIs — fewer false refusals, billed per-second (P3.5/ADR-017).
        body: JSON.stringify(unrestricted ? { prompt, force: 'gpu' } : { prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus(`Done (${data.job.provider}).`);
      setImageBase64(data.imageBase64);
      setOutputPath(data.job.output_path);
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Generate Image</h2>
      <label htmlFor="generate-prompt" className="block text-sm font-medium">
        Prompt
      </label>
      <textarea
        id="generate-prompt"
        className="w-full border p-2"
        rows={3}
        placeholder="A red fox in the snow, high contrast, grainy film look"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={unrestricted}
          onChange={(e) => setUnrestricted(e.target.checked)}
        />
        <span>
          Use unrestricted (Cloud-GPU)
          <span className="block text-xs text-gray-500">
            Routes to open-weight models on a rented GPU — fewer false refusals, billed per-second.
            Requires <code>RUNPOD_API_KEY</code> + <code>RUNPOD_IMAGE_ENDPOINT_ID</code>.
          </span>
        </span>
      </label>
      <button onClick={handleSubmit} disabled={isLoading}>
        {isLoading ? 'Generating…' : 'Generate'}
      </button>
      {status && <p className="text-sm">{status}</p>}
      {outputPath && <p className="text-xs text-gray-500">Saved to: {outputPath}</p>}
      {imageBase64 && (
        <img src={`data:image/png;base64,${imageBase64}`} alt={prompt} className="max-w-full border" />
      )}
    </section>
  );
}
