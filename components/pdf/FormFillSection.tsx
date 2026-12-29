'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';

export function FormFillSection() {
  const [file, setFile] = useState<File | null>(null);
  const [fieldsJson, setFieldsJson] = useState('');
  const [valuesJson, setValuesJson] = useState('{\n  \n}');
  const [flatten, setFlatten] = useState(false);
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [jobId, setJobId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleListFields() {
    if (!file) {
      setStatus('Select a PDF form first.');
      return;
    }
    setIsLoading(true);
    setStatus('Reading form fields…');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/pdf/form-fields', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setFieldsJson(JSON.stringify(data.fields, null, 2));
      setStatus('Fields loaded below — use their names as keys in the values JSON.');
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFill() {
    if (!file) {
      setStatus('Select a PDF form first.');
      return;
    }
    try {
      JSON.parse(valuesJson);
    } catch {
      setStatus('Values must be valid JSON, e.g. {"Name": "Ada"}');
      return;
    }
    setIsLoading(true);
    setStatus('Brewing…');
    setOutputPath('');
    setJobId('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('values', valuesJson);
      formData.append('flatten', String(flatten));
      const res = await fetch('/api/pdf/form-fill', { method: 'POST', body: formData });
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
      <h2 className="text-lg font-medium">Fill PDF Form</h2>
      <p className="text-xs text-gray-500">
        Load a PDF with fillable form fields, inspect their names, then fill them by name.
      </p>
      <Dropzone accept="application/pdf" onFilesSelected={(files) => setFile(files[0] ?? null)}>
        {file && <p className="text-xs text-gray-500">Selected: {file.name}</p>}
      </Dropzone>
      <button type="button" onClick={handleListFields} disabled={isLoading}>
        List fields
      </button>
      {fieldsJson && (
        <pre className="whitespace-pre-wrap border p-3 bg-gray-50 text-xs max-h-64 overflow-auto">{fieldsJson}</pre>
      )}
      <label htmlFor="form-fill-values" className="block text-sm font-medium">
        Field values (JSON: field name → value)
      </label>
      <textarea
        id="form-fill-values"
        className="w-full border p-2 font-mono text-sm"
        rows={6}
        value={valuesJson}
        onChange={(e) => setValuesJson(e.target.value)}
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} />
        Flatten (make filled values non-editable)
      </label>
      <button onClick={handleFill} disabled={isLoading}>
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
