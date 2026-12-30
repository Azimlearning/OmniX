'use client';

import { useState } from 'react';
import { useViewer } from '@/lib/visitor-client';
import { ImageOutput, requestImage, type ImageResult } from './imageRequest';

export function GenerateSection() {
  const viewer = useViewer();
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('');
  const [result, setResult] = useState<ImageResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [unrestricted, setUnrestricted] = useState(false);

  async function handleSubmit() {
    if (!prompt.trim()) {
      setStatus('Enter a prompt.');
      return;
    }
    setIsLoading(true);
    setStatus('Generating…');
    setResult(null);
    const text = prompt.trim();
    const response = await requestImage(
      '/api/image/generate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // force:'gpu' routes to the rented Cloud-GPU lane (open-weight models) instead of the
        // managed APIs — fewer false refusals, billed per-second (P3.5/ADR-017).
        body: JSON.stringify(unrestricted ? { prompt: text, force: 'gpu' } : { prompt: text }),
      },
      text
    );
    if ('error' in response) {
      setStatus(`Failed: ${response.error}`);
    } else {
      setStatus(`Done (${response.result.provider}).`);
      setResult(response.result);
    }
    setIsLoading(false);
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Generate Image</h2>
      <label htmlFor="generate-prompt" className="block text-sm font-medium">
        Prompt
      </label>
      <textarea
        id="generate-prompt"
        data-tour="generate-prompt"
        className="w-full border p-2"
        rows={3}
        maxLength={4000}
        placeholder="A red fox in the snow, high contrast, grainy film look"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />
      {viewer && !viewer.visitor && <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={unrestricted}
          onChange={(e) => setUnrestricted(e.target.checked)}
        />
        <span>
          Use unrestricted (Cloud-GPU)
          <span className="block text-xs text-gray-500">
            Routes to open-weight models on a rented GPU: fewer false refusals, billed per second.
            Requires <code>RUNPOD_API_KEY</code> + <code>RUNPOD_IMAGE_ENDPOINT_ID</code>.
          </span>
        </span>
      </label>}
      <button type="button" data-tour="generate-run" onClick={handleSubmit} disabled={isLoading}>
        {isLoading ? 'Generating…' : 'Generate'}
      </button>
      <p className="text-sm break-words" role="status">{status}</p>
      {result && <ImageOutput result={result} />}
    </section>
  );
}
