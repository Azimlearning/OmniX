'use client';
import { useState } from 'react';

export default function PdfManagerPage() {
  return (
    <main className="p-8 space-y-12 max-w-2xl">
      <h1 className="text-2xl font-semibold">PDF Manager</h1>
      <MergeSection />
      <AnalyzeSection />
    </main>
  );
}

function MergeSection() {
  const [files, setFiles] = useState<FileList | null>(null);
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleMerge() {
    if (!files || files.length < 2) {
      setStatus('Select at least 2 PDF files.');
      return;
    }
    setIsLoading(true);
    setStatus('Merging…');
    try {
      const formData = new FormData();
      Array.from(files).forEach((f) => formData.append('files', f));
      const res = await fetch('/api/pdf/merge', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus('Done.');
      setOutputPath(data.job.output_path);
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium">Merge PDFs</h2>
      <input type="file" accept="application/pdf" multiple onChange={(e) => setFiles(e.target.files)} />
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleMerge}
        disabled={isLoading}
      >
        {isLoading ? 'Merging…' : 'Merge'}
      </button>
      <p>{status}</p>
      {outputPath && <p className="text-sm text-gray-500">Saved to: {outputPath}</p>}
    </section>
  );
}

function AnalyzeSection() {
  const [text, setText] = useState('');
  const [instruction, setInstruction] = useState('Summarize this document in 3 bullet points.');
  const [result, setResult] = useState('');
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleAnalyze() {
    setIsLoading(true);
    setStatus('Asking Claude…');
    try {
      const res = await fetch('/api/pdf/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, instruction }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.job?.error ?? 'unknown error'}`);
        return;
      }
      setStatus(`Done (provider: ${data.job.provider}, est. cost: $${data.job.cost_estimate?.toFixed(4)})`);
      setResult(data.result);
    } catch (err) {
      setStatus(`Network error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium">Summarize (paste text)</h2>
      <textarea
        className="w-full border p-2"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste document text here…"
      />
      <input className="w-full border p-2" value={instruction} onChange={(e) => setInstruction(e.target.value)} />
      <button
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleAnalyze}
        disabled={isLoading}
      >
        {isLoading ? 'Analyzing…' : 'Analyze'}
      </button>
      <p>{status}</p>
      {result && <pre className="whitespace-pre-wrap border p-3 bg-gray-50">{result}</pre>}
    </section>
  );
}
