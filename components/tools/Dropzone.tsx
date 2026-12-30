'use client';

import { useId, useRef, useState } from 'react';

/** Does a dropped file match an input's accept list? Browsers only check this in the file picker. */
export function matchesAccept(file: { name: string; type: string }, accept?: string): boolean {
  if (!accept) return true;
  return accept.split(',').some((entry) => {
    const rule = entry.trim().toLowerCase();
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
    if (rule.endsWith('/*')) return file.type.startsWith(rule.slice(0, -1));
    // Some systems send no type at all, so fall back to the name: application/pdf means .pdf.
    return file.type === rule || (!file.type && file.name.toLowerCase().endsWith(`.${rule.split('/')[1]}`));
  });
}

export function Dropzone({
  label = 'Select files',
  hint = 'or drop the batch here',
  accept,
  multiple = false,
  disabled = false,
  onFilesSelected,
  children,
}: {
  label?: string;
  hint?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  onFilesSelected: (files: File[]) => void;
  children?: React.ReactNode;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [problem, setProblem] = useState('');

  function handleFiles(files: File[]) {
    if (!files.length) return;
    const usable = files.filter((file) => matchesAccept(file, accept));
    const rejected = files.filter((file) => !usable.includes(file));
    setProblem(rejected.length ? `Not a file this tool can use: ${rejected.map((file) => file.name).join(', ')}` : '');
    if (usable.length) onFilesSelected(multiple ? usable : [usable[0]]);
  }

  return (
    <div className="space-y-3">
      <div
        className="dropzone"
        data-tour="dropzone"
        data-dragging={isDragging}
        data-disabled={disabled}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!disabled) handleFiles(Array.from(e.dataTransfer.files));
        }}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          className="sr-only"
          aria-label={label}
          tabIndex={-1}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => {
            handleFiles(Array.from(e.target.files ?? []));
            // Lets the same file be chosen again after it was removed or edited.
            e.target.value = '';
          }}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          {label}
        </button>
        <p className="dropzone-hint">{hint}</p>
      </div>
      {problem && <p className="tool-status" data-tone="error" role="alert">{problem}</p>}
      {children}
    </div>
  );
}
