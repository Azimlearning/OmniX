'use client';

import { useState } from 'react';
import { readJson } from '@/lib/video/poll-client';

export function SeedanceSection() {
  const [values, setValues] = useState({ intent: '', subject: '', action: '', endpoint: '', camera: '', lighting: '', sound: '' });
  const [result, setResult] = useState('');
  const [status, setStatus] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  function update(key: keyof typeof values, value: string) { setValues((current) => ({ ...current, [key]: value })); }
  async function compile() {
    if (!values.intent || !values.subject || !values.action || !values.endpoint) { setStatus('Intent, subject, action, and endpoint are required.'); return; }
    setIsRunning(true);
    try {
      const response = await fetch('/api/video/seedance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      const data = await readJson(response);
      setResult(data.prompt ?? '');
      setStatus(response.ok ? 'Prompt ready. You can paste it into Generate Video.' : data.error ?? 'Unable to compile prompt.');
    } catch (error) {
      setStatus(`Network error: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsRunning(false);
    }
  }
  return <section className="tool-panel space-y-3">
    <h2 className="text-lg font-medium">Seedance Director</h2>
    <p className="text-xs text-gray-500">Build one coherent visual beat before spending a generation.</p>
    {([['intent', 'What should the viewer feel?'], ['subject', 'Subject and setting'], ['action', 'One visible action'], ['endpoint', 'How should the shot end'], ['camera', 'Camera and movement (optional)'], ['lighting', 'Motivated light (optional)'], ['sound', 'Diegetic sound (optional)']] as const).map(([key, label]) => <div key={key}>
      <label className="block text-sm font-medium" htmlFor={`seedance-${key}`}>{label}</label>
      <input id={`seedance-${key}`} className="w-full border p-2" value={values[key]} onChange={(e) => update(key, e.target.value)} />
    </div>)}
    <button onClick={compile} disabled={isRunning}>Compile prompt</button>
    <p className="text-sm">{status}</p>
    {result && <textarea className="w-full border p-2" rows={8} value={result} readOnly aria-label="Compiled Seedance prompt" />}
  </section>;
}
