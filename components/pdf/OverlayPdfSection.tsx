'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';

async function readJsonResponse(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Server returned ${res.status} (${res.headers.get('content-type') ?? 'unknown content type'}) instead of JSON.`);
  }
}

export function OverlayPdfSection() {
  const [basePdf, setBasePdf] = useState<File | null>(null);
  const [overlay, setOverlay] = useState<File | null>(null);
  const [opacity, setOpacity] = useState('100');
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [jobId, setJobId] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!basePdf || !overlay) {
      setStatus('Select both a base PDF and an overlay PDF.');
      return;
    }

    setBusy(true);
    setStatus('Brewing...');
    setJobId('');
    setOutputPath('');

    try {
      const form = new FormData();
      form.append('file', basePdf);
      form.append('overlay', overlay);
      form.append('opacity', opacity);

      const res = await fetch('/api/pdf/overlay', { method: 'POST', body: form });
      const data = await readJsonResponse(res);
      if (!res.ok) throw new Error(data.error ?? data.job?.error ?? 'Unable to overlay PDF');

      setJobId(data.job.id);
      setOutputPath(data.job.output_path);
      setStatus('Overlay applied.');
    } catch (error) {
      setStatus(`Failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Overlay PDF</h2>
      <p className="text-xs text-gray-500">Place one PDF over another. If the overlay has fewer pages, its last page is reused.</p>
      <Dropzone accept="application/pdf" onFilesSelected={(files) => setBasePdf(files[0] ?? null)}>
        {basePdf && <p className="text-xs text-gray-500">Base PDF: {basePdf.name}</p>}
      </Dropzone>
      <Dropzone accept="application/pdf" onFilesSelected={(files) => setOverlay(files[0] ?? null)}>
        {overlay && <p className="text-xs text-gray-500">Overlay PDF: {overlay.name}</p>}
      </Dropzone>
      <label className="block text-sm">
        Overlay opacity (%)
        <input
          type="number"
          min="0"
          max="100"
          className="mt-1 block w-full border p-2"
          value={opacity}
          onChange={(event) => setOpacity(event.target.value)}
        />
      </label>
      <button type="button" disabled={busy} onClick={submit}>{busy ? 'Brewing...' : 'Brew'}</button>
      <p>{status}</p>
      {jobId && <a href={outputPath ? `/api/workspace/download?key=${encodeURIComponent(outputPath)}` : `/api/workspace/download?jobId=${jobId}`} className="result-link">Download result</a>}
    </section>
  );
}
