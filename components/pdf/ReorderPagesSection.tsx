'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { PageThumbnailReorder } from './PageThumbnailReorder';

export function ReorderPagesSection() {
  const [file, setFile] = useState<File | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [jobId, setJobId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function handleFileSelected(files: File[]) {
    setFile(files[0] ?? null);
    setOrder([]);
    setOutputPath('');
    setStatus('');
  }

  async function handleSubmit() {
    if (!file || order.length === 0) {
      setStatus('Select a PDF first.');
      return;
    }
    setIsLoading(true);
    setStatus('Brewing…');
    setOutputPath('');
    setJobId('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('pageNumbers', order.join(','));
      const res = await fetch('/api/pdf/reorder', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus('Batch ready.');
      setOutputPath(data.job.output_path);
      setJobId(data.job.id);
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Reorder Pages</h2>
      <p className="text-xs text-gray-500">Select a PDF, then drag its pages into the order you want.</p>
      <Dropzone accept="application/pdf" disabled={isLoading} onFilesSelected={handleFileSelected} />
      {file && <PageThumbnailReorder file={file} order={order} onOrderChange={setOrder} disabled={isLoading} />}
      <button onClick={handleSubmit} disabled={isLoading || !file}>
        {isLoading ? 'Brewing…' : 'Brew'}
      </button>
      <p>{status}</p>
      {jobId && (
        <a
          href={outputPath ? `/api/workspace/download?key=${encodeURIComponent(outputPath)}` : `/api/workspace/download?jobId=${jobId}`}
          className="result-link"
        >
          Download result
        </a>
      )}
      {outputPath && <p className="text-xs text-gray-400">Saved: {outputPath}</p>}
    </section>
  );
}
