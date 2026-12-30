'use client';

import { useState } from 'react';

const ANALYZE_PRESETS = [
  { label: 'Summarize', instruction: 'Summarize this document in 3 bullet points.' },
  { label: 'Q&A', instruction: '' },
  {
    label: 'Extract as JSON',
    instruction: 'Extract the key fields and tables from this document. Return ONLY valid JSON, no other text.',
  },
  { label: 'Rewrite / condense', instruction: 'Rewrite and condense this document, preserving the key information.' },
  {
    label: 'Translate',
    instruction: 'Translate this document to English, preserving its structure and formatting. Edit this instruction to translate to a different language.',
  },
] as const;

export function AnalyzeSection() {
  const [text, setText] = useState('');
  const [preset, setPreset] = useState<string>(ANALYZE_PRESETS[0].label);
  const [instruction, setInstruction] = useState<string>(ANALYZE_PRESETS[0].instruction);
  const [result, setResult] = useState('');
  const [status, setStatus] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function handlePresetChange(label: string) {
    setPreset(label);
    const found = ANALYZE_PRESETS.find((p) => p.label === label);
    setInstruction(found?.instruction ?? '');
  }

  async function handleAnalyze() {
    if (!text.trim() || !instruction.trim()) {
      setStatus('Paste some text and provide an instruction.');
      return;
    }
    setIsLoading(true);
    setStatus('Asking Claude…');
    setResult('');
    try {
      const res = await fetch('/api/pdf/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, instruction }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(`Failed: ${data.error ?? data.job?.error ?? 'unknown error'}`);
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
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Ask about a document</h2>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Kind of answer">
        {ANALYZE_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            aria-pressed={preset === p.label}
            onClick={() => handlePresetChange(p.label)}
            className={preset === p.label ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'}
          >
            {p.label}
          </button>
        ))}
      </div>
      <label htmlFor="document-text" className="block text-sm font-medium">Document text</label>
      <textarea
        id="document-text"
        className="w-full border p-2"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste the text here"
      />
      <label htmlFor="instruction" className="block text-sm font-medium">
        Instruction
      </label>
      <input
        id="instruction"
        className="w-full border p-2"
        value={instruction}
        onChange={(e) => setInstruction(e.target.value)}
        placeholder="What is the total on this invoice?"
      />
      <button onClick={handleAnalyze} disabled={isLoading}>
        {isLoading ? 'Analyzing…' : 'Analyze'}
      </button>
      <p className="tool-status" role="status">{status}</p>
      {result && <pre className="whitespace-pre-wrap border p-3 bg-gray-50">{result}</pre>}
    </section>
  );
}
