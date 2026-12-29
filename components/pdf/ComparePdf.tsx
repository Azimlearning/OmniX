'use client';

import { useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Dropzone } from '@/components/tools/Dropzone';
import { openPdf } from '@/lib/pdf/browser';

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
        ? "The first PDF has no page here: the second one is longer."
        : !pageB
          ? "The second PDF has no page here: the first one is longer."
          : 'Red marks where the two pages differ.'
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
      const [docA, docB] = await Promise.all([openPdf(fileA), openPdf(fileB)]);
      void docARef.current?.loadingTask.destroy();
      void docBRef.current?.loadingTask.destroy();
      docARef.current = docA;
      docBRef.current = docB;
      setPageCount(Math.max(docA.numPages, docB.numPages));
      setPageIndex(0);
      await renderPage(0);
    } catch (err) {
      setStatus('One of the PDFs could not be opened. It may be locked or damaged: try Unlock PDF or Repair PDF first.');
      console.error(err);
    } finally {
      setIsBusy(false);
    }
  }

  async function goToPage(next: number) {
    if (next < 0 || next >= pageCount || isBusy) return;
    setIsBusy(true);
    setPageIndex(next);
    try {
      await renderPage(next);
    } catch (err) {
      setStatus('This page could not be drawn.');
      console.error(err);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <section className="tool-panel space-y-3">
      <h2 className="text-lg font-medium">Compare PDF</h2>
      <p className="tool-note">
        Compares two PDFs page by page, in your browser. Neither file is uploaded. Anything that
        differs shows in red.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Dropzone label="Select first PDF" hint="or drop it here" accept="application/pdf" onFilesSelected={(files) => setFileA(files[0] ?? null)}>
            {fileA && <p className="text-xs text-gray-500">Selected: {fileA.name}</p>}
          </Dropzone>
        </div>
        <div>
          <Dropzone label="Select second PDF" hint="or drop it here" accept="application/pdf" onFilesSelected={(files) => setFileB(files[0] ?? null)}>
            {fileB && <p className="text-xs text-gray-500">Selected: {fileB.name}</p>}
          </Dropzone>
        </div>
      </div>
      <button onClick={handleCompare} disabled={isBusy}>
        {isBusy ? 'Working…' : 'Compare'}
      </button>
      <p className="tool-status" role="status">{status}</p>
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
          <p className="text-xs font-medium text-gray-500">First PDF</p>
          <canvas ref={canvasARef} className="max-w-full border" />
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500">Second PDF</p>
          <canvas ref={canvasBRef} className="max-w-full border" />
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500">Differences</p>
          <canvas ref={canvasDiffRef} className="max-w-full border" />
        </div>
      </div>
    </section>
  );
}
