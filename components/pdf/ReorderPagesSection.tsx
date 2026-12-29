'use client';

import { useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { PageThumbnailReorder } from './PageThumbnailReorder';
import { ToolResult, useToolRun } from './toolRun';

export function ReorderPagesSection() {
  const [file, setFile] = useState<File | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const { busy, run, reset, ...result } = useToolRun();

  async function submit() {
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    form.append('pageNumbers', order.join(','));
    await run('/api/pdf/reorder', form);
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Reorder Pages</h2>
      <p className="tool-note">Select a PDF, then drag its pages into the order you want.</p>
      <Dropzone label="Select PDF" hint="or drop it here" accept="application/pdf" disabled={busy} onFilesSelected={([chosen]) => { setFile(chosen); setOrder([]); reset(); }}>
        {file && <p className="tool-note">Selected: {file.name}</p>}
      </Dropzone>
      {file && <PageThumbnailReorder file={file} order={order} onOrderChange={(next) => { setOrder(next); reset(); }} disabled={busy} />}
      <button type="button" onClick={() => void submit()} disabled={busy || order.length === 0}>{busy ? 'Brewing…' : 'Brew'}</button>
      <ToolResult {...result} />
    </section>
  );
}
