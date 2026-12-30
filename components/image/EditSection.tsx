'use client';

import { useState } from 'react';
import { shrinkPhoto } from '@/lib/image/shrink';
import { ImageOutput, requestImage, type ImageResult } from './imageRequest';
import { Dropzone } from '@/components/tools/Dropzone';

export function EditSection() {
  const [file, setFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('');
  const [result, setResult] = useState<ImageResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function choose(next: File | null) {
    setResult(null);
    const problem = !next
      ? ''
      : !['image/png', 'image/jpeg', 'image/webp'].includes(next.type)
        ? 'Use a PNG, JPEG or WebP image.'
        : next.size > 20 * 1024 * 1024
          ? 'The image is larger than 20 MB. Choose a smaller one.'
          : '';
    setFile(problem ? null : next);
    setStatus(problem);
  }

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
    setResult(null);
    const text = prompt.trim();
    const formData = new FormData();
    formData.append('image', await shrinkPhoto(file));
    formData.append('prompt', text);
    const response = await requestImage('/api/image/edit', { method: 'POST', body: formData }, text);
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
      <h2 className="text-lg font-medium">Edit Image</h2>
      <p className="text-xs text-gray-500">
        Inpainting, background removal, object swap/removal, style transfer: describe the edit you want. PNG, JPEG or WebP, up to 20 MB. Your image is sent to an AI provider.
      </p>
      <Dropzone
        label="Select an image"
        hint="or drop it here"
        accept="image/png,image/jpeg,image/webp"
        disabled={isLoading}
        onFilesSelected={(files) => choose(files[0] ?? null)}
      >
        {file && <p className="text-xs text-gray-500">Selected: {file.name}</p>}
      </Dropzone>
      <label htmlFor="edit-prompt" className="block text-sm font-medium">
        Edit instruction
      </label>
      <textarea
        id="edit-prompt"
        className="w-full border p-2"
        rows={3}
        maxLength={4000}
        placeholder="Remove the background and replace it with a beach scene"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />
      <button type="button" onClick={handleSubmit} disabled={isLoading}>
        {isLoading ? 'Editing…' : 'Edit'}
      </button>
      <p className="text-sm break-words" role="status">{status}</p>
      {result && <ImageOutput result={result} />}
    </section>
  );
}
