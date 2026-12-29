'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';

export function AddImageSection() {
  const [pdf, setPdf] = useState<File | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [scale, setScale] = useState('25');
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [jobId, setJobId] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!pdf || !image) return setStatus('Select both a PDF and a PNG or JPEG image.');
    setBusy(true); setStatus('Brewing…'); setJobId(''); setOutputPath('');
    try {
      const form = new FormData(); form.append('file', pdf); form.append('image', image); form.append('scale', scale);
      const res = await fetch('/api/pdf/add-image', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? data.job?.error ?? 'Unable to add image');
      setJobId(data.job.id); setOutputPath(data.job.output_path); setStatus('Image added.');
    } catch (error) { setStatus(`Failed: ${error instanceof Error ? error.message : String(error)}`); }
    finally { setBusy(false); }
  }
  return <section className="tool-panel space-y-3"><h2 className="text-lg font-medium">Add Image</h2><p className="text-xs text-gray-500">Place one PNG or JPEG image on every PDF page, starting at the bottom-left margin.</p><Dropzone accept="application/pdf" onFilesSelected={(files) => setPdf(files[0] ?? null)}>{pdf && <p className="text-xs text-gray-500">PDF: {pdf.name}</p>}</Dropzone><Dropzone accept="image/png,image/jpeg" onFilesSelected={(files) => setImage(files[0] ?? null)}>{image && <p className="text-xs text-gray-500">Image: {image.name}</p>}</Dropzone><label className="block text-sm">Image scale (%)<input type="number" min="1" max="400" className="mt-1 block w-full border p-2" value={scale} onChange={(event) => setScale(event.target.value)} /></label><button type="button" disabled={busy} onClick={submit}>{busy ? 'Brewing…' : 'Brew'}</button><p>{status}</p>{jobId && <a href={outputPath ? `/api/workspace/download?key=${encodeURIComponent(outputPath)}` : `/api/workspace/download?jobId=${jobId}`} className="result-link">Download result</a>}</section>;
}
