'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Drag-and-drop reordering of the *pages within one PDF* (as opposed to ReorderableFileList,
 * which reorders multiple separate files). `order` holds 1-based original page numbers in their
 * current (possibly reordered) sequence; the caller turns it into the "3,1,2" string
 * `/api/pdf/reorder` expects.
 */
export function PageThumbnailReorder({
  file,
  order,
  onOrderChange,
  disabled = false,
}: {
  file: File;
  order: number[];
  onOrderChange: (order: number[]) => void;
  disabled?: boolean;
}) {
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({});
  const [status, setStatus] = useState('');
  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setThumbnails({});
    setStatus('Loading pages…');

    async function run() {
      const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist');
      GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@6.1.200/build/pdf.worker.min.mjs';
      const doc = await getDocument({ data: await file.arrayBuffer() }).promise;
      if (cancelled) return;
      onOrderChange(Array.from({ length: doc.numPages }, (_, i) => i + 1));
      for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 0.35 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, viewport }).promise;
        if (cancelled) return;
        const dataUrl = canvas.toDataURL();
        setThumbnails((current) => ({ ...current, [pageNumber]: dataUrl }));
      }
      if (!cancelled) setStatus('');
    }

    run().catch((err) => {
      if (!cancelled) setStatus(`Failed to load pages: ${err instanceof Error ? err.message : String(err)}`);
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  function movePage(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    onOrderChange(next);
  }

  function handleDrop(targetIndex: number) {
    const from = dragIndexRef.current;
    dragIndexRef.current = null;
    setDragOverIndex(null);
    if (from === null || from === targetIndex) return;
    const next = [...order];
    const [moved] = next.splice(from, 1);
    next.splice(targetIndex, 0, moved);
    onOrderChange(next);
  }

  if (order.length === 0) return status ? <p className="text-sm text-gray-500">{status}</p> : null;

  return (
    <div className="reorder-list">
      <p className="reorder-list-label">Page order</p>
      <p className="text-xs text-gray-400">Drag pages into the order you want them saved.</p>
      {status && <p className="text-xs text-gray-500">{status}</p>}
      <ol className="reorder-grid">
        {order.map((pageNumber, index) => (
          <li
            key={pageNumber}
            className="reorder-card"
            draggable={!disabled}
            data-drag-over={dragOverIndex === index}
            onDragStart={() => {
              dragIndexRef.current = index;
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverIndex(index);
            }}
            onDragLeave={() => setDragOverIndex((current) => (current === index ? null : current))}
            onDrop={(e) => {
              e.preventDefault();
              handleDrop(index);
            }}
            onDragEnd={() => {
              dragIndexRef.current = null;
              setDragOverIndex(null);
            }}
          >
            <span className="reorder-index">{index + 1}</span>
            <span className="reorder-thumb">
              {thumbnails[pageNumber] ? <img src={thumbnails[pageNumber]} alt={`Page ${pageNumber}`} /> : <span className="reorder-thumb-fallback">…</span>}
            </span>
            <span className="reorder-name">Original page {pageNumber}</span>
            <span className="reorder-controls">
              <button type="button" onClick={() => movePage(index, -1)} disabled={disabled || index === 0}>Up</button>
              <button type="button" onClick={() => movePage(index, 1)} disabled={disabled || index === order.length - 1}>Down</button>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
