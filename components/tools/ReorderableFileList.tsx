'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Drag-and-drop reordering for a set of already-selected files (e.g. PDFs to merge, images to
 * combine into one PDF, clips to concatenate). Dragging is the primary interaction; Up/Down
 * buttons stay as the keyboard/accessible fallback — dragging alone isn't operable without a
 * pointer.
 */
export function ReorderableFileList({
  files,
  onReorder,
  getThumbnail,
  disabled = false,
  label,
  hint,
}: {
  files: File[];
  onReorder: (files: File[]) => void;
  /** Optional async thumbnail generator (e.g. pdf.js first-page render). Falls back to an
   * object URL for image files, and a generic icon otherwise. */
  getThumbnail?: (file: File) => Promise<string | null>;
  disabled?: boolean;
  label?: string;
  hint?: string;
}) {
  const [thumbnails, setThumbnails] = useState<Record<string, string | null>>({});
  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current = [];

    files.forEach((file, index) => {
      const key = `${index}-${file.name}-${file.size}`;
      if (thumbnails[key] !== undefined) return;
      if (getThumbnail) {
        getThumbnail(file).then((url) => {
          if (!cancelled) setThumbnails((current) => ({ ...current, [key]: url }));
        });
      } else if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.push(url);
        setThumbnails((current) => ({ ...current, [key]: url }));
      } else {
        setThumbnails((current) => ({ ...current, [key]: null }));
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, getThumbnail]);

  useEffect(() => () => objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url)), []);

  if (files.length === 0) return null;

  function moveFile(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    [next[index], next[target]] = [next[target], next[index]];
    onReorder(next);
  }

  function handleDrop(targetIndex: number) {
    const from = dragIndexRef.current;
    dragIndexRef.current = null;
    setDragOverIndex(null);
    if (from === null || from === targetIndex) return;
    const next = [...files];
    const [moved] = next.splice(from, 1);
    next.splice(targetIndex, 0, moved);
    onReorder(next);
  }

  return (
    <div className="reorder-list">
      {label && <p className="reorder-list-label">{label}</p>}
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
      <ol className="reorder-grid">
        {files.map((file, index) => {
          const key = `${index}-${file.name}-${file.size}`;
          const thumbnail = thumbnails[key];
          return (
            <li
              key={key}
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
                {thumbnail ? <img src={thumbnail} alt="" /> : <span className="reorder-thumb-fallback">{extLabel(file.name)}</span>}
              </span>
              <span className="reorder-name" title={file.name}>{file.name}</span>
              <span className="reorder-controls">
                <button type="button" onClick={() => moveFile(index, -1)} disabled={disabled || index === 0}>Up</button>
                <button type="button" onClick={() => moveFile(index, 1)} disabled={disabled || index === files.length - 1}>Down</button>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function extLabel(filename: string): string {
  const ext = filename.split('.').pop();
  return (ext ?? '?').slice(0, 4).toUpperCase();
}
