'use client';

import { useEffect, useRef, useState } from 'react';
import { moveItem } from '@/components/tools/ReorderableFileList';
import { openPdf, pageImage } from '@/lib/pdf/browser';

/**
 * Drag-and-drop reordering of the pages within one PDF (ReorderableFileList does the same for
 * separate files). `order` holds the original page numbers, from 1, in their current order.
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
  const [thumbnails, setThumbnails] = useState<{ file: File; images: Record<number, string> }>({ file, images: {} });
  const [status, setStatus] = useState('Loading pages…');
  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const announceOrder = useRef(onOrderChange);
  useEffect(() => {
    announceOrder.current = onOrderChange;
  });

  useEffect(() => {
    let cancelled = false;

    async function drawPages() {
      setStatus('Loading pages…');
      const document = await openPdf(file);
      try {
        if (cancelled) return;
        announceOrder.current(Array.from({ length: document.numPages }, (_, index) => index + 1));
        for (let page = 1; page <= document.numPages && !cancelled; page++) {
          const image = await pageImage(document, page, 0.35);
          if (cancelled) return;
          setThumbnails((current) => ({ file, images: { ...(current.file === file ? current.images : {}), [page]: image } }));
        }
        if (!cancelled) setStatus('');
      } finally {
        await document.loadingTask.destroy();
      }
    }

    drawPages().catch(() => {
      if (!cancelled) setStatus('The pages could not be shown. The PDF may be locked or damaged: try Unlock PDF or Repair PDF first.');
    });
    return () => {
      cancelled = true;
    };
  }, [file]);

  if (order.length === 0) return <p className="tool-status" role="status">{status}</p>;

  function handleDrop(targetIndex: number) {
    const from = dragIndexRef.current;
    dragIndexRef.current = null;
    setDragOverIndex(null);
    if (from !== null) onOrderChange(moveItem(order, from, targetIndex));
  }

  return (
    <div className="reorder-list">
      <p className="reorder-list-label">Page order</p>
      <p className="tool-note">Drag pages into the order you want them saved.</p>
      {status && <p className="tool-status" role="status">{status}</p>}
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
              {thumbnails.file === file && thumbnails.images[pageNumber] ? <img src={thumbnails.images[pageNumber]} alt={`Page ${pageNumber}`} /> : <span className="reorder-thumb-fallback">…</span>}
            </span>
            <span className="reorder-name">Page {pageNumber}</span>
            <span className="reorder-controls">
              <button type="button" aria-label={`Move page ${pageNumber} up`} onClick={() => onOrderChange(moveItem(order, index, index - 1))} disabled={disabled || index === 0}>Up</button>
              <button type="button" aria-label={`Move page ${pageNumber} down`} onClick={() => onOrderChange(moveItem(order, index, index + 1))} disabled={disabled || index === order.length - 1}>Down</button>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
