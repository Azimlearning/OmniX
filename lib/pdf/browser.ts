import type { PDFDocumentProxy } from 'pdfjs-dist';

// Imported on first use: pdf.js needs browser features at import time, and it is 400 KB that most
// pages never use. The legacy build carries the polyfills older Safari and Firefox need.
export async function openPdf(file: File): Promise<PDFDocumentProxy> {
  // The check also tells the bundler to leave the worker out of the server build.
  if (typeof window !== 'undefined') {
    const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    GlobalWorkerOptions.workerSrc ||= new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
    return getDocument({ data: await file.arrayBuffer() }).promise;
  }
  throw new Error('PDF previews are drawn in the browser.');
}

/** Draws one page and returns it as an image URL. */
export async function pageImage(document: PDFDocumentProxy, pageNumber: number, scale: number): Promise<string> {
  const page = await document.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, viewport }).promise;
  page.cleanup();
  return canvas.toDataURL('image/png');
}

export async function firstPageImage(file: File): Promise<string | null> {
  try {
    const document = await openPdf(file);
    try {
      return await pageImage(document, 1, 0.3);
    } finally {
      await document.loadingTask.destroy();
    }
  } catch {
    return null;
  }
}
