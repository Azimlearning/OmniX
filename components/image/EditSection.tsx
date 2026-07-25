'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';

export function EditSection() {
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
      <Dropzone accept="image/*" disabled={isLoading} onFilesSelected={(files) => setFile(files[0] ?? null)}>
        {file && <p className="text-xs text-gray-500">Selected: {file.name}</p>}
      </Dropzone>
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
      <button onClick={handleSubmit} disabled={isLoading}>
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
