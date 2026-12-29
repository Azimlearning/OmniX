'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { ToolResult, useToolRun } from './toolRun';

export function OverlayPdfSection() {
  const [base, setBase] = useState<File | null>(null);
  const [overlay, setOverlay] = useState<File | null>(null);
  const [opacity, setOpacity] = useState('100');
  const { busy, run, reset, fail, ...result } = useToolRun();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!base || !overlay) return fail('Select both PDFs: the one underneath and the one on top.');
    const form = new FormData();
    form.append('file', base);
    form.append('overlay', overlay);
    form.append('opacity', opacity);
    await run('/api/pdf/overlay', form, 'Overlay applied.');
  }

  return (
    <form className="tool-panel space-y-3" onSubmit={submit} noValidate>
      <h2 className="text-lg font-medium">Overlay PDF</h2>
      <p className="tool-note">Places one PDF over another, such as a letterhead. If the top PDF has fewer pages, its last page is used again.</p>
      <Dropzone label="Select bottom PDF" hint="or drop it here" accept="application/pdf" disabled={busy} onFilesSelected={([file]) => { setBase(file); reset(); }}>
        {base && <p className="tool-note">Underneath: {base.name}</p>}
      </Dropzone>
      <Dropzone label="Select top PDF" hint="or drop it here" accept="application/pdf" disabled={busy} onFilesSelected={([file]) => { setOverlay(file); reset(); }}>
        {overlay && <p className="tool-note">On top: {overlay.name}</p>}
      </Dropzone>
      <label className="block text-sm font-medium">
        Opacity of the top PDF (%)
        <input type="number" min="0" max="100" className="mt-1 block w-full border p-2" value={opacity} onChange={(event) => { setOpacity(event.target.value); reset(); }} />
      </label>
      <button type="submit" disabled={busy}>{busy ? 'Brewing…' : 'Brew'}</button>
      <ToolResult {...result} />
    </form>
  );
}
