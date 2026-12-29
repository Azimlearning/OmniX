'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { ToolResult, useToolRun } from './toolRun';

const FIELDS = [['title', 'Title'], ['author', 'Author'], ['subject', 'Subject'], ['keywords', 'Keywords (separated by commas)']] as const;
type Values = Record<(typeof FIELDS)[number][0], string>;
const EMPTY: Values = { title: '', author: '', subject: '', keywords: '' };

export function MetadataSection() {
  const [file, setFile] = useState<File | null>(null);
  const [values, setValues] = useState(EMPTY);
  const { busy, run, reset, fail, ...result } = useToolRun();

  async function send(chosen: File | null, action: 'read' | 'write' | 'remove', done: string) {
    if (!chosen) {
      fail('Select a PDF first.');
      return null;
    }
    const form = new FormData();
    form.append('file', chosen);
    form.append('action', action);
    if (action === 'write') Object.entries(values).forEach(([name, value]) => form.append(name, value));
    return run('/api/pdf/metadata', form, done);
  }

  // Reads straight away: saving before reading would silently blank out what the file already says.
  async function choose(chosen: File) {
    setFile(chosen);
    setValues(EMPTY);
    const data = await send(chosen, 'read', 'Change any field, then save.');
    const found = (data?.metadata ?? {}) as { title?: string; author?: string; subject?: string; keywords?: string[] };
    setValues({ title: found.title ?? '', author: found.author ?? '', subject: found.subject ?? '', keywords: (found.keywords ?? []).join(', ') });
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Change Metadata</h2>
      <p className="tool-note">See, change or remove the title, author and other details stored inside a PDF.</p>
      <Dropzone label="Select PDF" hint="or drop it here" accept="application/pdf" disabled={busy} onFilesSelected={([chosen]) => void choose(chosen)}>
        {file && <p className="tool-note">Selected: {file.name}</p>}
      </Dropzone>
      {FIELDS.map(([name, label]) => (
        <label key={name} className="block text-sm font-medium">
          {label}
          <input className="mt-1 block w-full border p-2" value={values[name]} disabled={busy || !file} onChange={(event) => { setValues({ ...values, [name]: event.target.value }); reset(); }} />
        </label>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void send(file, 'write', 'Metadata saved.')} disabled={busy || !file}>{busy ? 'Brewing…' : 'Save metadata'}</button>
        <button type="button" onClick={() => void send(file, 'remove', 'All metadata removed.')} disabled={busy || !file}>Remove all metadata</button>
      </div>
      <ToolResult {...result} />
    </section>
  );
}
