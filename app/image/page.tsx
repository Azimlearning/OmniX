'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';

// Konva touches `window`/`canvas` at import time, so it can't render on the server — load it client-only.
const ManualCanvas = dynamic(() => import('@/components/image/ManualCanvas'), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">Loading canvas…</p>,
});

export default function ImageEditorPage() {
  return (
    <main className="p-8 space-y-10">
      <h1 className="text-2xl font-semibold">Image Editor</h1>
      <div className="max-w-2xl space-y-10">
        <GenerateSection />
        <EditSection />
      </div>
      <ManualCanvas />
    </main>
  );
}

function EditSection() {
  const [file, setFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    if (!file) {
      setStatus('Select an image.');
      return;
    }
    if (!prompt.trim()) {
      setStatus('Enter an edit instruction.');
      return;
    }
    setIsLoading(true);
    setStatus('Editing…');
    setImageBase64('');
    setOutputPath('');
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('prompt', prompt);
      const res = await fetch('/api/image/edit', { method: 'POST', body: formData });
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
    <section className="space-y-3 border-t pt-6">
      <h2 className="text-lg font-medium">Edit Image</h2>
      <p className="text-xs text-gray-500">
        Inpainting, background removal, object swap/removal, style transfer — describe the edit you want.
      </p>
      <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <label htmlFor="edit-prompt" className="block text-sm font-medium">
        Edit instruction
      </label>
      <textarea
        id="edit-prompt"
        className="w-full border p-2"
        rows={3}
        placeholder="Remove the background and replace it with a beach scene"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={isLoading}
      >
        {isLoading ? 'Editing…' : 'Edit'}
      </button>
      {status && <p className="text-sm">{status}</p>}
      {outputPath && <p className="text-xs text-gray-500">Saved to: {outputPath}</p>}
      {imageBase64 && (
        <img src={`data:image/png;base64,${imageBase64}`} alt={prompt} className="max-w-full border" />
      )}
    </section>
  );
}

function GenerateSection() {
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [isLoading, setIsLoading] = useState(false);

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
        body: JSON.stringify({ prompt }),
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
    <section className="space-y-3 border-t pt-6">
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
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={isLoading}
      >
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
