'use client';

import { useEffect, useRef, useState } from 'react';

/** Moves one item of a list, returning a new list. */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

let nextId = 0;
const ids = new WeakMap<File, number>();
/** A stable key for a File, so moving it does not redraw its preview. */
function fileId(file: File): number {
  if (!ids.has(file)) ids.set(file, ++nextId);
  return ids.get(file)!;
}

/**
 * Drag-and-drop reordering for a set of already-selected files (PDFs to merge, images to combine
 * into one PDF, clips to join). Dragging is the primary interaction; the Up and Down buttons do
 * the same from a keyboard or a phone.
 */
export function ReorderableFileList({
  files,
  onReorder,
  onRemove,
  getThumbnail,
  disabled = false,
  label,
  hint,
}: {
  files: File[];
  onReorder: (files: File[]) => void;
  onRemove?: (file: File) => void;
  /** Optional async thumbnail generator (e.g. a PDF's first page). Images show themselves, and
   * anything else shows its file ending. */
  getThumbnail?: (file: File) => Promise<string | null>;
  disabled?: boolean;
  label?: string;
  hint?: string;
}) {
  const [thumbnails, setThumbnails] = useState<Record<number, string | null>>({});
  const requested = useRef(new Set<number>());
  const objectUrls = useRef<string[]>([]);
  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    for (const file of files) {
      const id = fileId(file);
      if (requested.current.has(id)) continue;
      requested.current.add(id);
      let thumbnail: Promise<string | null> | undefined;
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        objectUrls.current.push(url);
        thumbnail = Promise.resolve(url);
      } else {
        thumbnail = getThumbnail?.(file);
      }
      void thumbnail?.then((url) => setThumbnails((current) => ({ ...current, [id]: url })));
    }
  }, [files, getThumbnail]);

  useEffect(() => {
    const seen = requested.current;
    const urls = objectUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.length = 0;
      seen.clear();
    };
  }, []);

  if (files.length === 0) return null;

  function handleDrop(targetIndex: number) {
    const from = dragIndexRef.current;
    dragIndexRef.current = null;
    setDragOverIndex(null);
    if (from !== null) onReorder(moveItem(files, from, targetIndex));
  }

  return (
    <div className="reorder-list">
      {label && <p className="reorder-list-label">{label}</p>}
      {hint && <p className="tool-note">{hint}</p>}
      <ol className="reorder-grid">
        {files.map((file, index) => {
          const thumbnail = thumbnails[fileId(file)];
          return (
            <li
              key={fileId(file)}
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
                e.stopPropagation();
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
                <button type="button" aria-label={`Move ${file.name} up`} onClick={() => onReorder(moveItem(files, index, index - 1))} disabled={disabled || index === 0}>Up</button>
                <button type="button" aria-label={`Move ${file.name} down`} onClick={() => onReorder(moveItem(files, index, index + 1))} disabled={disabled || index === files.length - 1}>Down</button>
                {onRemove && <button type="button" aria-label={`Remove ${file.name}`} onClick={() => onRemove(file)} disabled={disabled}>×</button>}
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
