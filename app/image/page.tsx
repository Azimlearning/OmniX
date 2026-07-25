'use client';
import { Suspense, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ToolGallery, type GalleryTool } from '@/components/tools/ToolGallery';

// Konva touches `window`/`canvas` at import time, so it can't render on the server — load it client-only.
const ManualCanvas = dynamic(() => import('@/components/image/ManualCanvas'), {
  ssr: false,
  loading: () => <p className="text-sm text-gray-500">Loading canvas…</p>,
});

export default function ImageEditorPage() {
  return <Suspense fallback={<ToolPageLoading />}><ImageEditorContent /></Suspense>;
}

function ImageEditorContent() {
  const activeTool = useSearchParams().get('tool');
  if (!activeTool) return <ToolGallery module="image" title="Image Editor" description="Choose a focused image workspace. OmniX labels whether your image stays local or is sent to an AI provider." tools={IMAGE_TOOLS} />;
  const toolName = IMAGE_TOOLS.find((tool) => tool.id === activeTool)?.title ?? 'Image Tool';
  return (
    <main className="module-page module-image focused-tool-page space-y-6">
      <Link className="back-link" href="/image">← All Image tools</Link>
      <p className="module-kicker">Image editor · focused workspace</p>
      <h1>{toolName}</h1>
      {activeTool === 'generate' && <GenerateSection />}
      {activeTool === 'edit' && <EditSection />}
      {activeTool === 'canvas' && <ManualCanvas />}
    </main>
  );
}

function ToolPageLoading() {
  return <main className="module-page module-image"><p className="module-kicker">Loading workspace</p></main>;
}

const IMAGE_TOOLS: GalleryTool[] = [
  { id: 'canvas', icon: '▧', title: 'Layer Canvas', description: 'Crop, mask, composite, and adjust images in the local canvas.' },
  { id: 'generate', icon: '✺', title: 'Generate Image', description: 'Create an image from a prompt using the configured AI providers.', leaves: true, cost: '~11¢' },
  { id: 'edit', icon: '✎', title: 'Edit Image', description: 'Describe an inpainting, removal, replacement, or style edit.', leaves: true, cost: '~11¢' },
];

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
    <section className="tool-panel space-y-3">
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
