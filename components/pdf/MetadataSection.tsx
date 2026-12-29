'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';

type Values = { title: string; author: string; subject: string; keywords: string };
const emptyValues: Values = { title: '', author: '', subject: '', keywords: '' };

export function MetadataSection() {
  const [file, setFile] = useState<File | null>(null);
  const [values, setValues] = useState<Values>(emptyValues);
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [jobId, setJobId] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(action: 'read' | 'write' | 'remove') {
    if (!file) return setStatus('Select a PDF first.');
    setBusy(true); setStatus(action === 'read' ? 'Reading metadata…' : action === 'remove' ? 'Removing metadata…' : 'Saving metadata…'); setJobId(''); setOutputPath('');
    try {
      const form = new FormData(); form.append('file', file); form.append('action', action);
      Object.entries(values).forEach(([key, value]) => form.append(key, value));
      const response = await fetch('/api/pdf/metadata', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? data.job?.error ?? 'Request failed');
      if (action === 'read') {
        const next = data.metadata ?? {};
        setValues({ title: next.title ?? '', author: next.author ?? '', subject: next.subject ?? '', keywords: (next.keywords ?? []).join(', ') });
        setStatus('Metadata loaded. Edit any field, then save.');
      } else { setJobId(data.job.id); setOutputPath(data.job.output_path); setStatus(action === 'remove' ? 'Metadata removed.' : 'Metadata saved.'); }
    } catch (error) { setStatus(`Failed: ${error instanceof Error ? error.message : String(error)}`); }
    finally { setBusy(false); }
  }

  return <section className="tool-panel space-y-3"><h2 className="text-lg font-medium">Change Metadata</h2><p className="text-xs text-gray-500">Read, update, or remove a PDF’s document-information metadata.</p><Dropzone accept="application/pdf" onFilesSelected={(files) => setFile(files[0] ?? null)}>{file && <p className="text-xs text-gray-500">Selected: {file.name}</p>}</Dropzone><button type="button" onClick={() => submit('read')} disabled={busy}>Read metadata</button>{(Object.keys(values) as (keyof Values)[]).map((key) => <label key={key} className="block text-sm capitalize">{key}<input className="mt-1 block w-full border p-2" value={values[key]} onChange={(event) => setValues({ ...values, [key]: event.target.value })} /></label>)}<div className="flex gap-2"><button type="button" onClick={() => submit('write')} disabled={busy}>{busy ? 'Brewing…' : 'Save metadata'}</button><button type="button" onClick={() => submit('remove')} disabled={busy}>Remove metadata</button></div><p>{status}</p>{jobId && <a href={outputPath ? `/api/workspace/download?key=${encodeURIComponent(outputPath)}` : `/api/workspace/download?jobId=${jobId}`} className="result-link">Download result</a>}</section>;
}
