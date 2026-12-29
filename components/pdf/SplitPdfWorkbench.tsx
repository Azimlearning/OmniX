'use client';

import { useEffect, useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';

type Mode = 'range' | 'pages' | 'size';
type Range = { from: number; to: number };

async function pdfPageCount(file: File) {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist');
  GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@6.1.200/build/pdf.worker.min.mjs';
  const document = await getDocument({ data: await file.arrayBuffer() }).promise;
  return document.numPages;
}

async function pdfPagePreview(file: File, pageNumber: number) {
  const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist');
  GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@6.1.200/build/pdf.worker.min.mjs';
  const pdf = await getDocument({ data: await file.arrayBuffer() }).promise;
  const page = await pdf.getPage(Math.max(1, Math.min(pageNumber, pdf.numPages)));
  const viewport = page.getViewport({ scale: 0.28 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, viewport }).promise;
  return canvas.toDataURL('image/png');
}

export function SplitPdfWorkbench() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [previews, setPreviews] = useState<{ first: string; last: string } | null>(null);
  const [mode, setMode] = useState<Mode>('range');
  const [ranges, setRanges] = useState<Range[]>([{ from: 1, to: 1 }]);
  const [pagesPerFile, setPagesPerFile] = useState(1);
  const [maxMegabytes, setMaxMegabytes] = useState(5);
  const [status, setStatus] = useState('');
  const [outputPath, setOutputPath] = useState('');
  const [isWorking, setIsWorking] = useState(false);

  useEffect(() => {
    if (!file) return;
    let active = true;
    setPageCount(null);
    setPreviews(null);
    setStatus('Reading document…');
    void pdfPageCount(file)
      .then((count) => {
        if (!active) return;
        setPageCount(count);
        setRanges([{ from: 1, to: count }]);
        setStatus('Choose how to split your document.');
        void Promise.all([pdfPagePreview(file, 1), pdfPagePreview(file, count)]).then(([first, last]) => active && setPreviews({ first, last })).catch(() => undefined);
      })
      .catch(() => active && setStatus('Could not read the page count. You can still set your split points.'));
    return () => { active = false; };
  }, [file]);

  const maxPage = pageCount ?? Math.max(...ranges.map((range) => range.to), 1);
  const splitPoints = mode === 'pages'
    ? Array.from({ length: Math.max(0, Math.ceil(maxPage / pagesPerFile) - 1) }, (_, index) => (index + 1) * pagesPerFile)
    : ranges.map((range) => range.to).filter((to) => to < maxPage);

  function updateRange(index: number, key: keyof Range, value: number) {
    setRanges((current) => current.map((range, i) => i === index ? { ...range, [key]: value } : range));
  }

  function addRange() {
    const previous = ranges[ranges.length - 1];
    const from = Math.min(maxPage, Math.max(1, previous.to + 1));
    setRanges((current) => [...current, { from, to: maxPage }]);
  }

  async function splitDocument() {
    if (!file) return;
    setIsWorking(true);
    setOutputPath('');
    setStatus('Splitting PDF…');
    try {
      const form = new FormData();
      form.append('file', file);
      const endpoint = mode === 'size' ? '/api/pdf/split-by-size' : '/api/pdf/split';
      if (mode === 'size') form.append('maxMegabytes', String(maxMegabytes));
      else if (mode === 'range') form.append('ranges', JSON.stringify(ranges));
      else form.append('pageNumbers', splitPoints.join(','));
      const response = await fetch(endpoint, { method: 'POST', body: form });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? data.job?.error ?? 'Unable to split this PDF');
      if (!data.job?.output_path) throw new Error('The server completed without a downloadable result.');
      setOutputPath(data.job.output_path);
      setStatus('Your split files are ready.');
    } catch (error) {
      setStatus(`Failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <section className="split-workbench" aria-label="PDF splitter">
      {!file ? (
        <div className="split-empty-state">
          <p className="split-eyebrow">Document workspace</p>
          <h2>Drop in a PDF to begin</h2>
          <p>Set page ranges, split into equal batches, or create files below a chosen size.</p>
          <Dropzone label="Select PDF" hint="or drop a PDF here" accept="application/pdf" onFilesSelected={(files) => setFile(files[0] ?? null)} />
        </div>
      ) : (
        <>
          <div className="split-stage">
            <div className="split-stage-topline">
              <div><p className="split-eyebrow">Loaded document</p><strong>{file.name}</strong></div>
              <button type="button" className="split-change-file" onClick={() => setFile(null)} disabled={isWorking}>Change PDF</button>
            </div>
            <div className="split-preview" aria-label="Selected PDF preview">
              <article className="split-page-card">{previews?.first ? <img src={previews.first} alt="Preview of first PDF page" /> : <><span>PDF</span><strong>1</strong><small>First page</small></>}</article>
              <div className="split-preview-dots">•••</div>
              <article className="split-page-card">{previews?.last ? <img src={previews.last} alt="Preview of last PDF page" /> : <><span>PDF</span><strong>{pageCount ?? '—'}</strong><small>Last page</small></>}</article>
            </div>
            <p className="split-stage-note">{pageCount ? `${pageCount} pages detected` : 'Inspecting pages'} · output downloads as a ZIP</p>
          </div>

          <aside className="split-controls">
            <header><p className="split-eyebrow">PDF tool</p><h2>Split</h2></header>
            <div className="split-mode-tabs" role="tablist" aria-label="Split method">
              {([['range', 'Range'], ['pages', 'Pages'], ['size', 'Size']] as const).map(([value, label]) => (
                <button key={value} type="button" role="tab" aria-selected={mode === value} data-active={mode === value} onClick={() => setMode(value)}>{label}</button>
              ))}
            </div>

            <div className="split-control-body">
              {mode === 'range' && <>
                <h3>Custom ranges</h3><p>Each range becomes its own PDF. Adjust the start and end pages below.</p>
                <div className="split-range-list">
                  {ranges.map((range, index) => <div className="split-range-row" key={index}>
                    <span>Range {index + 1}</span>
                    <label>From<input type="number" min="1" max={maxPage} value={range.from} onChange={(event) => updateRange(index, 'from', Number(event.target.value))} /></label>
                    <label>To<input type="number" min="1" max={maxPage} value={range.to} onChange={(event) => updateRange(index, 'to', Number(event.target.value))} /></label>
                    {ranges.length > 1 && <button type="button" className="split-remove-range" onClick={() => setRanges((current) => current.filter((_, i) => i !== index))}>Remove</button>}
                  </div>)}
                </div>
                <button type="button" className="split-add-range" onClick={addRange}>+ Add range</button>
              </>}
              {mode === 'pages' && <><h3>Split every number of pages</h3><p>Create equally sized PDFs in sequence.</p><label className="split-field-label">Pages per PDF<input type="number" min="1" max={maxPage} value={pagesPerFile} onChange={(event) => setPagesPerFile(Math.max(1, Number(event.target.value)))} /></label><p className="split-calculation">{pageCount ? `${Math.ceil(pageCount / pagesPerFile)} files will be created.` : 'The file count appears after page inspection.'}</p></>}
              {mode === 'size' && <><h3>Split by file size</h3><p>Create sequential PDFs close to your maximum size.</p><label className="split-field-label">Maximum size (MB)<input type="number" min="1" max="100" value={maxMegabytes} onChange={(event) => setMaxMegabytes(Math.max(1, Number(event.target.value)))} /></label><p className="split-calculation">Useful for email attachments and upload limits.</p></>}
            </div>
          <footer className="split-action-area"><p>{status}</p>{outputPath ? <a className="result-link" href={`/api/workspace/download?key=${encodeURIComponent(outputPath)}`}>Download split ZIP</a> : <button type="button" onClick={splitDocument} disabled={isWorking || (mode === 'pages' && splitPoints.length === 0)}>{isWorking ? 'Splitting…' : 'Split PDF →'}</button>}</footer>
          </aside>
        </>
      )}
    </section>
  );
}
