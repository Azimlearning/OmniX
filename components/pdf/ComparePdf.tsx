'use client';

import { useRef, useState } from 'react';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Dropzone } from '@/components/tools/Dropzone';

// No Stirling endpoint exists for this (confirmed against source — Stirling's own newer frontend
// does this client-side too, not via a REST call), so this is a self-contained browser feature:
// nothing is ever uploaded. Worker is loaded from a CDN pinned to the installed pdfjs-dist version
// (6.1.200) rather than bundled — same CDN-first, self-host-if-flaky posture P4 Stage A used for
// MediaPipe's WASM/model assets.
GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@6.1.200/build/pdf.worker.min.mjs';

const DIFF_THRESHOLD = 32; // per-channel abs difference above which a pixel counts as "different"

export default function ComparePdf() {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [status, setStatus] = useState('');
  const [diffPercent, setDiffPercent] = useState<number | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const canvasARef = useRef<HTMLCanvasElement>(null);
  const canvasBRef = useRef<HTMLCanvasElement>(null);
  const canvasDiffRef = useRef<HTMLCanvasElement>(null);
  const docARef = useRef<PDFDocumentProxy | null>(null);
  const docBRef = useRef<PDFDocumentProxy | null>(null);

  async function renderPage(index: number) {
    const docA = docARef.current;
    const docB = docBRef.current;
    const canvasA = canvasARef.current;
    const canvasB = canvasBRef.current;
    const canvasDiff = canvasDiffRef.current;
    if (!docA || !docB || !canvasA || !canvasB || !canvasDiff) return;

    setStatus('Rendering…');
    const scale = 1.2;
    const pageA = index < docA.numPages ? await docA.getPage(index + 1) : null;
    const pageB = index < docB.numPages ? await docB.getPage(index + 1) : null;
    const viewportA = pageA?.getViewport({ scale });
    const viewportB = pageB?.getViewport({ scale });
    const width = Math.max(viewportA?.width ?? 0, viewportB?.width ?? 0, 1);
    const height = Math.max(viewportA?.height ?? 0, viewportB?.height ?? 0, 1);

    for (const c of [canvasA, canvasB, canvasDiff]) {
      c.width = width;
      c.height = height;
    }
    const ctxA = canvasA.getContext('2d');
    const ctxB = canvasB.getContext('2d');
    const ctxDiff = canvasDiff.getContext('2d');
    if (!ctxA || !ctxB || !ctxDiff) return;
    ctxA.fillStyle = '#ffffff';
    ctxA.fillRect(0, 0, width, height);
    ctxB.fillStyle = '#ffffff';
    ctxB.fillRect(0, 0, width, height);

    if (pageA && viewportA) await pageA.render({ canvas: canvasA, viewport: viewportA }).promise;
    if (pageB && viewportB) await pageB.render({ canvas: canvasB, viewport: viewportB }).promise;

    const imgA = ctxA.getImageData(0, 0, width, height);
    const imgB = ctxB.getImageData(0, 0, width, height);
    const diffData = ctxDiff.createImageData(width, height);
    let diffPixels = 0;
    for (let i = 0; i < imgA.data.length; i += 4) {
      const dr = Math.abs(imgA.data[i] - imgB.data[i]);
      const dg = Math.abs(imgA.data[i + 1] - imgB.data[i + 1]);
      const db = Math.abs(imgA.data[i + 2] - imgB.data[i + 2]);
      if (dr > DIFF_THRESHOLD || dg > DIFF_THRESHOLD || db > DIFF_THRESHOLD) {
        diffPixels++;
        diffData.data[i] = 255;
        diffData.data[i + 1] = 0;
        diffData.data[i + 2] = 0;
        diffData.data[i + 3] = 255;
      } else {
        const gray = (imgA.data[i] + imgA.data[i + 1] + imgA.data[i + 2]) / 3;
        diffData.data[i] = gray;
        diffData.data[i + 1] = gray;
        diffData.data[i + 2] = gray;
        diffData.data[i + 3] = 120;
      }
    }
    ctxDiff.putImageData(diffData, 0, 0);
    setDiffPercent((diffPixels / (width * height)) * 100);
    setStatus(
      !pageA
        ? "Document A doesn't have this page (B has more pages)."
        : !pageB
          ? "Document B doesn't have this page (A has more pages)."
          : 'Rendered — red pixels in the diff view mark where the pages differ.'
    );
  }

  async function handleCompare() {
    if (!fileA || !fileB) {
      setStatus('Select two PDFs to compare.');
      return;
    }
    setIsBusy(true);
    setStatus('Loading documents…');
    setDiffPercent(null);
    try {
      const [bufA, bufB] = await Promise.all([fileA.arrayBuffer(), fileB.arrayBuffer()]);
      const [docA, docB] = await Promise.all([
        getDocument({ data: bufA }).promise,
        getDocument({ data: bufB }).promise,
      ]);
      docARef.current = docA;
      docBRef.current = docB;
      setPageCount(Math.max(docA.numPages, docB.numPages));
      setPageIndex(0);
      await renderPage(0);
    } catch (err) {
      setStatus(`Failed to load: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsBusy(false);
    }
  }

  async function goToPage(next: number) {
    if (next < 0 || next >= pageCount || isBusy) return;
    setIsBusy(true);
    setPageIndex(next);
    await renderPage(next);
    setIsBusy(false);
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Compare PDF</h2>
      <p className="text-xs text-gray-500">
        Renders both PDFs entirely in your browser — neither file is ever uploaded. Differing regions
        are highlighted red in the diff view (pixel comparison, page by page).
      </p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium">Document A</label>
          <Dropzone accept="application/pdf" onFilesSelected={(files) => setFileA(files[0] ?? null)}>
            {fileA && <p className="text-xs text-gray-500">Selected: {fileA.name}</p>}
          </Dropzone>
        </div>
        <div>
          <label className="block text-sm font-medium">Document B</label>
          <Dropzone accept="application/pdf" onFilesSelected={(files) => setFileB(files[0] ?? null)}>
            {fileB && <p className="text-xs text-gray-500">Selected: {fileB.name}</p>}
          </Dropzone>
        </div>
      </div>
      <button onClick={handleCompare} disabled={isBusy}>
        {isBusy ? 'Working…' : 'Compare'}
      </button>
      <p>{status}</p>
      {diffPercent !== null && (
        <p className="text-sm text-gray-500">~{diffPercent.toFixed(2)}% of this page&rsquo;s pixels differ.</p>
      )}
      {pageCount > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            className="rounded border px-2 py-1 disabled:opacity-40"
            onClick={() => goToPage(pageIndex - 1)}
            disabled={pageIndex === 0 || isBusy}
          >
            Prev
          </button>
          <span>
            Page {pageIndex + 1} / {pageCount}
          </span>
          <button
            type="button"
            className="rounded border px-2 py-1 disabled:opacity-40"
            onClick={() => goToPage(pageIndex + 1)}
            disabled={pageIndex >= pageCount - 1 || isBusy}
          >
            Next
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 overflow-auto sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium text-gray-500">A</p>
          <canvas ref={canvasARef} className="max-w-full border" />
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500">B</p>
          <canvas ref={canvasBRef} className="max-w-full border" />
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500">Diff</p>
          <canvas ref={canvasDiffRef} className="max-w-full border" />
        </div>
      </div>
    </section>
  );
}
