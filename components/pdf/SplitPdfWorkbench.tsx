'use client';

import { useEffect, useState } from 'react';
import { Dropzone } from '@/components/tools/Dropzone';
import { openPdf, pageImage } from '@/lib/pdf/browser';
import { downloadHref, useToolRun } from './toolRun';

type Mode = 'range' | 'pages' | 'size';
type Range = { from: number; to: number };

export function SplitPdfWorkbench() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [previews, setPreviews] = useState<{ first: string; last: string } | null>(null);
  const [mode, setMode] = useState<Mode>('range');
  const [ranges, setRanges] = useState<Range[]>([{ from: 1, to: 1 }]);
  const [pagesPerFile, setPagesPerFile] = useState(1);
  const [maxMegabytes, setMaxMegabytes] = useState(5);
  const [notice, setNotice] = useState('');
  const { busy, run, reset, status, failed, outputKey } = useToolRun();

  useEffect(() => {
    if (!file) return;
    let active = true;
    async function inspect(chosen: File) {
      const document = await openPdf(chosen);
      try {
        const last = document.numPages;
        if (!active) return;
        setPageCount(last);
        setRanges([{ from: 1, to: last }]);
        setNotice('Choose how to split your document.');
        const images = { first: await pageImage(document, 1, 0.28), last: await pageImage(document, last, 0.28) };
        if (active) setPreviews(images);
      } finally {
        await document.loadingTask.destroy();
      }
    }
    inspect(file).catch(() => active && setNotice('The pages could not be shown. You can still set your split points.'));
    return () => { active = false; };
  }, [file]);

  function choose(chosen: File | null) {
    setFile(chosen);
    setPageCount(null);
    setPreviews(null);
    setNotice('Reading document…');
    reset();
  }

  // Any change makes the finished ZIP out of date, so the button comes back.
  function change(update: () => void) {
    update();
    reset();
  }

  const maxPage = pageCount ?? Math.max(...ranges.map((range) => range.to), 1);
  const splitPoints = mode === 'pages'
    ? Array.from({ length: Math.max(0, Math.ceil(maxPage / pagesPerFile) - 1) }, (_, index) => (index + 1) * pagesPerFile)
    : ranges.map((range) => range.to).filter((to) => to < maxPage);

  function updateRange(index: number, key: keyof Range, value: number) {
    change(() => setRanges((current) => current.map((range, i) => i === index ? { ...range, [key]: value } : range)));
  }

  function addRange() {
    const previous = ranges[ranges.length - 1];
    const from = Math.min(maxPage, Math.max(1, previous.to + 1));
    change(() => setRanges((current) => [...current, { from, to: maxPage }]));
  }

  async function splitDocument() {
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    if (mode === 'size') form.append('maxMegabytes', String(maxMegabytes));
    else if (mode === 'range') form.append('ranges', JSON.stringify(ranges));
    else form.append('pageNumbers', splitPoints.join(','));
    await run(mode === 'size' ? '/api/pdf/split-by-size' : '/api/pdf/split', form, 'Your split files are ready.');
  }

  return (
    <section className="split-workbench" aria-label="PDF splitter">
      {!file ? (
        <div className="split-empty-state">
          <p className="split-eyebrow">Document workspace</p>
          <h2>Drop in a PDF to begin</h2>
          <p>Set page ranges, split into equal batches, or create files below a chosen size.</p>
          <Dropzone label="Select PDF" hint="or drop a PDF here" accept="application/pdf" onFilesSelected={([chosen]) => choose(chosen)} />
        </div>
      ) : (
        <>
          <div className="split-stage">
            <div className="split-stage-topline">
              <div><p className="split-eyebrow">Loaded document</p><strong>{file.name}</strong></div>
              <button type="button" className="split-change-file" onClick={() => choose(null)} disabled={busy}>Change PDF</button>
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
                <button key={value} type="button" role="tab" aria-selected={mode === value} data-active={mode === value} onClick={() => change(() => setMode(value))}>{label}</button>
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
                    {ranges.length > 1 && <button type="button" className="split-remove-range" onClick={() => change(() => setRanges((current) => current.filter((_, i) => i !== index)))}>Remove</button>}
                  </div>)}
                </div>
                <button type="button" className="split-add-range" onClick={addRange}>+ Add range</button>
              </>}
              {mode === 'pages' && <><h3>Split every number of pages</h3><p>Create equally sized PDFs in sequence.</p><label className="split-field-label">Pages per PDF<input type="number" min="1" max={maxPage} value={pagesPerFile} onChange={(event) => change(() => setPagesPerFile(Math.max(1, Math.floor(Number(event.target.value)))))} /></label><p className="split-calculation">{pageCount ? `${Math.ceil(pageCount / pagesPerFile)} files will be created.` : 'The file count appears after page inspection.'}</p></>}
              {mode === 'size' && <><h3>Split by file size</h3><p>Create sequential PDFs close to your maximum size.</p><label className="split-field-label">Maximum size (MB)<input type="number" min="1" max="100" value={maxMegabytes} onChange={(event) => change(() => setMaxMegabytes(Math.max(1, Number(event.target.value))))} /></label><p className="split-calculation">Useful for email attachments and upload limits.</p></>}
            </div>
          <footer className="split-action-area">
            <p className="tool-status" data-tone={failed ? 'error' : undefined} role={failed ? 'alert' : 'status'}>{status || notice}</p>
            {outputKey
              ? <a className="result-link" href={downloadHref(outputKey)} download>Download split ZIP</a>
              : <button type="button" onClick={() => void splitDocument()} disabled={busy || (mode === 'pages' && splitPoints.length === 0)}>{busy ? 'Splitting…' : 'Split PDF'}</button>}
          </footer>
          </aside>
        </>
      )}
    </section>
  );
}
